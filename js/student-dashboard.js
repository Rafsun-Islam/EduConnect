
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let currentStudent = null;

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('student')) {
        return;
    }

    await loadDashboardData();
    setupEventListeners();
    console.log('✅ Student Dashboard Loaded');
});

async function loadDashboardData() {
    try {
        const user = Auth.getCurrentUser();
        currentStudent = DB.findOne('students', { userId: user.user.id });

        if (!currentStudent) {
            Utils.showMessage('message', 'Student profile not found', 'error');
            return;
        }

        
        document.getElementById('studentName').textContent = currentStudent.firstName;

        
        await loadStatistics();

        
        await loadRecentApplications();

        
        await loadRecentInquiries();

        
        loadConsultantInfo();

    } catch (error) {
        console.error('Error loading dashboard:', error);
        Utils.showMessage('message', 'Error loading dashboard data', 'error');
    }
}

async function loadStatistics() {
    try {
        const applications = await API.applications.getAll({ studentId: currentStudent.id });

        const stats = {
            total: applications.length,
            accepted: applications.filter(app => app.status === 'Accepted').length,
            pending: applications.filter(app => 
                app.status === 'Submitted' || app.status === 'Processing'
            ).length,
            rejected: applications.filter(app => app.status === 'Rejected').length
        };

        document.getElementById('totalApplications').textContent = stats.total;
        document.getElementById('acceptedApplications').textContent = stats.accepted;
        document.getElementById('pendingApplications').textContent = stats.pending;
        document.getElementById('rejectedApplications').textContent = stats.rejected;

    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

async function loadRecentApplications() {
    try {
        const applications = await API.applications.getAll({ studentId: currentStudent.id });
        const recentApps = applications.slice(0, 5);

        const listEl = document.getElementById('recentApplicationsList');

        if (recentApps.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📝</div>
                    <p>No applications yet</p>
                </div>
            `;
            return;
        }

        listEl.innerHTML = recentApps.map(app => `
            <li class="recent-item">
                <div class="recent-item-header">
                    <h4 class="recent-item-title">${app.university.name}</h4>
                    <span class="badge ${Utils.getStatusClass(app.status)}">${app.status}</span>
                </div>
                <p class="recent-item-meta">
                    ${app.course.name} • Applied ${Utils.formatDate(app.createdAt)}
                </p>
            </li>
        `).join('');

    } catch (error) {
        console.error('Error loading recent applications:', error);
    }
}

async function loadRecentInquiries() {
    try {
        const inquiries = await API.inquiries.getAll({ studentId: currentStudent.id });
        const recentInq = inquiries.slice(0, 5);

        const listEl = document.getElementById('recentInquiriesList');

        if (recentInq.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">💬</div>
                    <p>No inquiries yet</p>
                </div>
            `;
            return;
        }

        listEl.innerHTML = recentInq.map(inq => `
            <li class="recent-item">
                <div class="recent-item-header">
                    <h4 class="recent-item-title">${inq.subject}</h4>
                    <span class="badge ${Utils.getStatusClass(inq.status)}">${inq.status}</span>
                </div>
                <p class="recent-item-meta">
                    ${inq.category} • ${Utils.formatDate(inq.createdAt)}
                </p>
            </li>
        `).join('');

    } catch (error) {
        console.error('Error loading recent inquiries:', error);
    }
}

function loadConsultantInfo() {
    const consultantInfoEl = document.getElementById('consultantInfo');

    if (!currentStudent.assignedConsultant) {
        consultantInfoEl.innerHTML = `
            <div class="no-consultant">
                <p>No consultant assigned yet</p>
            </div>
        `;
        return;
    }

    const consultant = DB.getById('consultants', currentStudent.assignedConsultant);

    if (!consultant) {
        consultantInfoEl.innerHTML = `
            <div class="no-consultant">
                <p>Consultant information not available</p>
            </div>
        `;
        return;
    }

    consultantInfoEl.innerHTML = `
        <div class="consultant-info">
            <div class="consultant-avatar">
                ${consultant.firstName.charAt(0)}${consultant.lastName.charAt(0)}
            </div>
            <div class="consultant-details">
                <h3>${consultant.firstName} ${consultant.lastName}</h3>
                <p>📧 ${consultant.email}</p>
                <p>📞 ${consultant.phone || 'Not available'}</p>
            </div>
        </div>
    `;
}

function setupEventListeners() {
    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}