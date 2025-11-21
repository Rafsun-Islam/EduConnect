
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let currentStudent = null;
let allApplications = [];
let filteredApplications = [];

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('student')) {
        return;
    }

    await loadApplications();
    setupEventListeners();
    displayApplications(filteredApplications);
    console.log('✅ Student Applications Page Loaded');
});

async function loadApplications() {
    try {
        const user = Auth.getCurrentUser();
        currentStudent = DB.findOne('students', { userId: user.user.id });

        if (!currentStudent) {
            Utils.showMessage('message', 'Student profile not found', 'error');
            return;
        }

        allApplications = await API.applications.getAll({ studentId: currentStudent.id });
        filteredApplications = [...allApplications];

    } catch (error) {
        console.error('Error loading applications:', error);
        Utils.showMessage('message', 'Error loading applications', 'error');
    }
}

function setupEventListeners() {
    
    document.getElementById('searchInput').addEventListener('input', filterApplications);

    
    document.getElementById('statusFilter').addEventListener('change', filterApplications);

    
    document.getElementById('resetFilters').addEventListener('click', () => {
        document.getElementById('searchInput').value = '';
        document.getElementById('statusFilter').value = '';
        filteredApplications = [...allApplications];
        displayApplications(filteredApplications);
    });

    
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('applicationModal').addEventListener('click', (e) => {
        if (e.target.id === 'applicationModal') closeModal();
    });

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function filterApplications() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;

    filteredApplications = allApplications.filter(app => {
        const matchesSearch = !searchTerm || 
            app.university.name.toLowerCase().includes(searchTerm) ||
            app.course.name.toLowerCase().includes(searchTerm);

        const matchesStatus = !statusFilter || app.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    displayApplications(filteredApplications);
}

function displayApplications(applications) {
    const grid = document.getElementById('applicationsGrid');
    const emptyState = document.getElementById('emptyState');

    if (applications.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    grid.innerHTML = applications.map(app => `
        <div class="application-card">
            <div class="application-header">
                <div class="application-header-top">
                    <span class="application-number">${app.applicationNumber}</span>
                    <span class="badge ${Utils.getStatusClass(app.status)}">${app.status}</span>
                </div>
                <div class="application-title">
                    <div class="university-logo-small">
                        ${app.university.name.charAt(0)}
                    </div>
                    <div>
                        <h3>${app.university.name}</h3>
                        <p>${app.university.city}, ${app.university.country}</p>
                    </div>
                </div>
            </div>
            <div class="application-body">
                <div class="application-info">
                    <div class="info-group">
                        <span class="info-icon">🎓</span>
                        <div class="info-content">
                            <div class="info-label">Course</div>
                            <div class="info-value">${app.course.name}</div>
                        </div>
                    </div>
                    <div class="info-group">
                        <span class="info-icon">📚</span>
                        <div class="info-content">
                            <div class="info-label">Degree</div>
                            <div class="info-value">${app.course.degree}</div>
                        </div>
                    </div>
                    <div class="info-group">
                        <span class="info-icon">📅</span>
                        <div class="info-content">
                            <div class="info-label">Intake</div>
                            <div class="info-value">${app.intake.month} ${app.intake.year}</div>
                        </div>
                    </div>
                    <div class="info-group">
                        <span class="info-icon">💰</span>
                        <div class="info-content">
                            <div class="info-label">Tuition Fee</div>
                            <div class="info-value">${app.course.currency} ${app.course.tuitionFee.toLocaleString()}</div>
                        </div>
                    </div>
                </div>

                ${app.timeline && app.timeline.length > 0 ? `
                    <div class="timeline">
                        <div class="timeline-title">Application Timeline</div>
                        <div class="timeline-items">
                            ${app.timeline.slice(-3).map((item, index) => `
                                <div class="timeline-item ${index === app.timeline.length - 1 ? 'active' : ''}">
                                    <div class="timeline-status">${item.status}</div>
                                    <div class="timeline-date">${Utils.formatDate(item.date)}</div>
                                    ${item.note ? `<div style="font-size: 0.75rem; color: var(--text-secondary);">${item.note}</div>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
            <div class="application-footer">
                <button class="btn btn-primary btn-small" onclick="viewApplication('${app.id}')">
                    View Details
                </button>
                ${app.status === 'Draft' ? `
                    <button class="btn btn-danger btn-small" onclick="deleteApplication('${app.id}')">
                        Delete
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

window.viewApplication = function(appId) {
    const app = allApplications.find(a => a.id === appId);
    if (!app) return;

    const modal = document.getElementById('applicationModal');
    const content = document.getElementById('modalContent');

    content.innerHTML = `
        <h2>${app.university.name}</h2>
        <p style="color: var(--text-secondary); margin-bottom: 2rem;">
            ${app.course.name} - ${app.course.degree}
        </p>

        <div class="detail-section">
            <h3>Application Details</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Application Number</div>
                    <div class="detail-value">${app.applicationNumber}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Status</div>
                    <div class="detail-value">
                        <span class="badge ${Utils.getStatusClass(app.status)}">${app.status}</span>
                    </div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Intake</div>
                    <div class="detail-value">${app.intake.month} ${app.intake.year}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Applied Date</div>
                    <div class="detail-value">${Utils.formatDate(app.createdAt)}</div>
                </div>
            </div>
        </div>

        <div class="detail-section">
            <h3>Course Information</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Duration</div>
                    <div class="detail-value">${app.course.duration.value} ${app.course.duration.unit}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Tuition Fee</div>
                    <div class="detail-value">${app.course.currency} ${app.course.tuitionFee.toLocaleString()}</div>
                </div>
            </div>
        </div>

        ${app.consultant ? `
            <div class="detail-section">
                <h3>Assigned Consultant</h3>
                <div style="padding: 1rem; background-color: var(--light-color); border-radius: var(--border-radius);">
                    <strong>${app.consultant.firstName} ${app.consultant.lastName}</strong><br>
                    <span style="color: var(--text-secondary);">📧 ${app.consultant.email}</span>
                </div>
            </div>
        ` : ''}

        <div class="detail-section">
            <h3>Complete Timeline</h3>
            <div class="timeline">
                <div class="timeline-items">
                    ${app.timeline.map((item, index) => `
                        <div class="timeline-item ${index === app.timeline.length - 1 ? 'active' : ''}">
                            <div class="timeline-status">${item.status}</div>
                            <div class="timeline-date">${Utils.formatDate(item.date)}</div>
                            ${item.note ? `<div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.25rem;">${item.note}</div>` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;

    modal.classList.remove('hidden');
};

window.deleteApplication = async function(appId) {
    if (!confirm('Are you sure you want to delete this application?')) {
        return;
    }

    try {
        DB.delete('applications', appId);
        Utils.showMessage('message', 'Application deleted successfully', 'success');
        await loadApplications();
        displayApplications(filteredApplications);
    } catch (error) {
        console.error('Error deleting application:', error);
        Utils.showMessage('message', 'Error deleting application', 'error');
    }
};

function closeModal() {
    document.getElementById('applicationModal').classList.add('hidden');
}