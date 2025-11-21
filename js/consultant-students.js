
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let currentConsultant = null;
let allStudents = [];
let filteredStudents = [];

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('consultant')) {
        return;
    }

    await loadStudents();
    setupEventListeners();
    displayStudents(filteredStudents);
    console.log('✅ Consultant Students Page Loaded');
});

async function loadStudents() {
    try {
        const user = Auth.getCurrentUser();
        currentConsultant = DB.findOne('consultants', { userId: user.user.id });

        if (!currentConsultant) {
            Utils.showMessage('message', 'Consultant profile not found', 'error');
            return;
        }

        allStudents = await API.students.getAll({ consultantId: currentConsultant.id });
        filteredStudents = [...allStudents];

    } catch (error) {
        console.error('Error loading students:', error);
        Utils.showMessage('message', 'Error loading students', 'error');
    }
}

function setupEventListeners() {
    
    document.getElementById('searchInput').addEventListener('input', filterStudents);

    
    document.getElementById('statusFilter').addEventListener('change', filterStudents);

    
    document.getElementById('resetFilters').addEventListener('click', () => {
        document.getElementById('searchInput').value = '';
        document.getElementById('statusFilter').value = '';
        filteredStudents = [...allStudents];
        displayStudents(filteredStudents);
    });

    
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('studentModal').addEventListener('click', (e) => {
        if (e.target.id === 'studentModal') closeModal();
    });

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function filterStudents() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;

    filteredStudents = allStudents.filter(student => {
        const matchesSearch = !searchTerm || 
            student.firstName.toLowerCase().includes(searchTerm) ||
            student.lastName.toLowerCase().includes(searchTerm) ||
            student.email.toLowerCase().includes(searchTerm);

        const matchesStatus = !statusFilter || student.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    displayStudents(filteredStudents);
}

function displayStudents(students) {
    const grid = document.getElementById('studentsGrid');
    const emptyState = document.getElementById('emptyState');

    if (students.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    grid.innerHTML = students.map(student => {
        const applications = DB.getByField('applications', 'studentId', student.id);
        const inquiries = DB.getByField('inquiries', 'studentId', student.id);

        return `
            <div class="student-card">
                <div class="student-header">
                    <div class="student-avatar">
                        ${student.firstName.charAt(0)}${student.lastName.charAt(0)}
                    </div>
                    <h3 class="student-name">${student.firstName} ${student.lastName}</h3>
                    <p class="student-email">${student.email}</p>
                </div>
                <div class="student-body">
                    <div class="student-info">
                        <div class="info-row">
                            <span class="info-label">Country:</span>
                            <span class="info-value">${student.country || 'N/A'}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Phone:</span>
                            <span class="info-value">${student.phone || 'N/A'}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Status:</span>
                            <span class="info-value">
                                <span class="badge ${Utils.getStatusClass(student.status)}">${student.status}</span>
                            </span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Joined:</span>
                            <span class="info-value">${Utils.formatDate(student.createdAt)}</span>
                        </div>
                    </div>
                    <div class="student-stats">
                        <div class="stat-box">
                            <div class="stat-box-value">${applications.length}</div>
                            <div class="stat-box-label">Apps</div>
                        </div>
                        <div class="stat-box">
                            <div class="stat-box-value">${applications.filter(a => a.status === 'Accepted').length}</div>
                            <div class="stat-box-label">Accepted</div>
                        </div>
                        <div class="stat-box">
                            <div class="stat-box-value">${inquiries.length}</div>
                            <div class="stat-box-label">Inquiries</div>
                        </div>
                    </div>
                </div>
                <div class="student-footer">
                    <button class="btn btn-primary" onclick="viewStudent('${student.id}')">
                        View Details
                    </button>
                    <button class="btn btn-secondary" onclick="addNote('${student.id}')">
                        Add Note
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

window.viewStudent = async function(studentId) {
    const student = allStudents.find(s => s.id === studentId);
    if (!student) return;

    const applications = await API.applications.getAll({ studentId: student.id });
    const inquiries = await API.inquiries.getAll({ studentId: student.id });

    const modal = document.getElementById('studentModal');
    const content = document.getElementById('modalContent');

    content.innerHTML = `
        <h2>${student.firstName} ${student.lastName}</h2>
        <p style="color: var(--text-secondary); margin-bottom: 2rem;">${student.email}</p>

        <div class="detail-section">
            <h3>Personal Information</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Country</div>
                    <div class="detail-value">${student.country || 'N/A'}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Phone</div>
                    <div class="detail-value">${student.phone || 'N/A'}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Date of Birth</div>
                    <div class="detail-value">${student.dateOfBirth ? Utils.formatDate(student.dateOfBirth) : 'N/A'}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Status</div>
                    <div class="detail-value">
                        <span class="badge ${Utils.getStatusClass(student.status)}">${student.status}</span>
                    </div>
                </div>
            </div>
        </div>

        ${student.education && student.education.length > 0 ? `
            <div class="detail-section">
                <h3>Education Background</h3>
                ${student.education.map(edu => `
                    <div style="padding: 1rem; background-color: var(--light-color); border-radius: var(--border-radius); margin-bottom: 0.5rem;">
                        <strong>${edu.institution}</strong><br>
                        ${edu.degree} in ${edu.fieldOfStudy}<br>
                        <small style="color: var(--text-secondary);">
                            ${Utils.formatDate(edu.startDate)} - ${Utils.formatDate(edu.endDate)}
                            ${edu.gpa ? ` • GPA: ${edu.gpa}` : ''}
                        </small>
                    </div>
                `).join('')}
            </div>
        ` : ''}

        ${student.languageTests && student.languageTests.length > 0 ? `
            <div class="detail-section">
                <h3>Language Tests</h3>
                ${student.languageTests.map(test => `
                    <div style="display: flex; justify-content: space-between; padding: 1rem; background-color: var(--light-color); border-radius: var(--border-radius); margin-bottom: 0.5rem;">
                        <span><strong>${test.testName}</strong> • ${Utils.formatDate(test.date)}</span>
                        <span style="font-size: 1.25rem; font-weight: 700; color: var(--secondary-color);">${test.score}</span>
                    </div>
                `).join('')}
            </div>
        ` : ''}

        <div class="detail-section">
            <h3>Applications (${applications.length})</h3>
            ${applications.length > 0 ? `
                <div style="max-height: 200px; overflow-y: auto;">
                    ${applications.map(app => `
                        <div style="padding: 0.75rem; border-left: 4px solid var(--secondary-color); background-color: var(--light-color); border-radius: var(--border-radius); margin-bottom: 0.5rem;">
                            <strong>${app.university.name}</strong><br>
                            <small>${app.course.name} • <span class="badge ${Utils.getStatusClass(app.status)}">${app.status}</span></small>
                        </div>
                    `).join('')}
                </div>
            ` : '<p style="color: var(--text-secondary);">No applications yet</p>'}
        </div>

        <div class="detail-section">
            <h3>Inquiries (${inquiries.length})</h3>
            ${inquiries.length > 0 ? `
                <div style="max-height: 200px; overflow-y: auto;">
                    ${inquiries.map(inq => `
                        <div style="padding: 0.75rem; border-left: 4px solid var(--warning-color); background-color: var(--light-color); border-radius: var(--border-radius); margin-bottom: 0.5rem;">
                            <strong>${inq.subject}</strong><br>
                            <small>${inq.category} • <span class="badge ${Utils.getStatusClass(inq.status)}">${inq.status}</span></small>
                        </div>
                    `).join('')}
                </div>
            ` : '<p style="color: var(--text-secondary);">No inquiries yet</p>'}
        </div>

        ${student.notes ? `
            <div class="detail-section">
                <h3>Notes</h3>
                <div style="padding: 1rem; background-color: var(--light-color); border-radius: var(--border-radius);">
                    ${student.notes}
                </div>
            </div>
        ` : ''}
    `;

    modal.classList.remove('hidden');
};

window.addNote = function(studentId) {
    const student = allStudents.find(s => s.id === studentId);
    if (!student) return;

    const note = prompt(`Add a note for ${student.firstName} ${student.lastName}:`, student.notes || '');
    
    if (note !== null) {
        try {
            DB.update('students', studentId, { notes: note });
            Utils.showMessage('message', 'Note added successfully', 'success');
            loadStudents();
        } catch (error) {
            console.error('Error adding note:', error);
            Utils.showMessage('message', 'Error adding note', 'error');
        }
    }
};

function closeModal() {
    document.getElementById('studentModal').classList.add('hidden');
}