
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let allConsultants = [];
let isEditMode = false;
let currentConsultantId = null;

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('admin')) {
        return;
    }

    await loadConsultants();
    setupEventListeners();
    displayConsultants(allConsultants);
    console.log('✅ Admin Consultants Page Loaded');
});

async function loadConsultants() {
    try {
        allConsultants = await API.consultants.getAll();
    } catch (error) {
        console.error('Error loading consultants:', error);
        Utils.showMessage('message', 'Error loading consultants', 'error');
    }
}

function setupEventListeners() {
    
    document.getElementById('addConsultantBtn').addEventListener('click', openAddConsultantModal);

    
    document.getElementById('consultantForm').addEventListener('submit', handleConsultantSubmit);

    
    setupModalClosers();

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function displayConsultants(consultants) {
    const grid = document.getElementById('consultantsGrid');
    const emptyState = document.getElementById('emptyState');

    if (consultants.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    grid.innerHTML = consultants.map(consultant => {
        const students = consultant.assignedStudents || [];
        const user = DB.getById('users', consultant.userId);

        return `
            <div class="consultant-card">
                <div class="consultant-header">
                    <div class="consultant-avatar">
                        ${consultant.firstName.charAt(0)}${consultant.lastName.charAt(0)}
                    </div>
                    <h3 class="consultant-name">${consultant.firstName} ${consultant.lastName}</h3>
                    <p class="consultant-email">${consultant.email}</p>
                </div>
                <div class="consultant-body">
                    <div class="consultant-info">
                        <div class="info-row">
                            <span class="info-label">Phone:</span>
                            <span class="info-value">${consultant.phone || 'N/A'}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Experience:</span>
                            <span class="info-value">${consultant.experience || 0} years</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Status:</span>
                            <span class="info-value">
                                <span class="availability-indicator ${consultant.availability}">
                                    <span class="availability-dot"></span>
                                    ${consultant.availability}
                                </span>
                            </span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Active:</span>
                            <span class="info-value">
                                <span class="status-badge ${user?.isActive ? 'active' : 'inactive'}">
                                    ${user?.isActive ? 'Active' : 'Inactive'}
                                </span>
                            </span>
                        </div>
                    </div>

                    ${consultant.specialization && consultant.specialization.length > 0 ? `
                        <div style="margin: 1rem 0;">
                            <strong style="font-size: 0.875rem; color: var(--text-secondary);">Specialization:</strong>
                            <div class="specialization-tags">
                                ${consultant.specialization.map(spec => 
                                    `<span class="specialization-tag">${spec}</span>`
                                ).join('')}
                            </div>
                        </div>
                    ` : ''}

                    <div class="performance-grid">
                        <div class="metric-box">
                            <div class="metric-value">${students.length}</div>
                            <div class="metric-label">Students</div>
                        </div>
                        <div class="metric-box">
                            <div class="metric-value">${consultant.performance?.successfulApplications || 0}</div>
                            <div class="metric-label">Success</div>
                        </div>
                    </div>
                </div>
                <div class="consultant-footer">
                    <button class="btn btn-primary" onclick="viewConsultant('${consultant.id}')">
                        View
                    </button>
                    <button class="btn btn-secondary" onclick="editConsultant('${consultant.id}')">
                        Edit
                    </button>
                    <button class="btn btn-warning" onclick="assignStudents('${consultant.id}')">
                        Assign
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function openAddConsultantModal() {
    isEditMode = false;
    currentConsultantId = null;
    
    document.getElementById('modalTitle').textContent = 'Add New Consultant';
    document.getElementById('consultantForm').reset();
    document.getElementById('password').required = true;
    
    
    document.querySelectorAll('#specializationSelector input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
    });
    
    document.getElementById('consultantModal').classList.remove('hidden');
}

window.editConsultant = function(consultantId) {
    const consultant = allConsultants.find(c => c.id === consultantId);
    if (!consultant) return;

    isEditMode = true;
    currentConsultantId = consultantId;
    
    document.getElementById('modalTitle').textContent = 'Edit Consultant';
    
    
    document.getElementById('firstName').value = consultant.firstName;
    document.getElementById('lastName').value = consultant.lastName;
    document.getElementById('email').value = consultant.email;
    document.getElementById('phone').value = consultant.phone || '';
    document.getElementById('experience').value = consultant.experience || 0;
    document.getElementById('availability').value = consultant.availability || 'available';
    
    
    document.getElementById('password').required = false;
    document.getElementById('password').value = '';
    
    
    document.querySelectorAll('#specializationSelector input[type="checkbox"]').forEach(cb => {
        cb.checked = consultant.specialization?.includes(cb.value) || false;
    });
    
    document.getElementById('consultantModal').classList.remove('hidden');
};

window.viewConsultant = function(consultantId) {
    const consultant = allConsultants.find(c => c.id === consultantId);
    if (!consultant) return;

    const students = consultant.assignedStudents?.map(sid => DB.getById('students', sid)).filter(s => s) || [];

    const content = `
        <h2>${consultant.firstName} ${consultant.lastName}</h2>
        <p style="color: var(--text-secondary); margin-bottom: 2rem;">${consultant.email}</p>

        <div class="detail-section">
            <h3>Information</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Phone</div>
                    <div class="detail-value">${consultant.phone || 'N/A'}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Experience</div>
                    <div class="detail-value">${consultant.experience || 0} years</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Availability</div>
                    <div class="detail-value">
                        <span class="availability-indicator ${consultant.availability}">
                            <span class="availability-dot"></span>
                            ${consultant.availability}
                        </span>
                    </div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Joined</div>
                    <div class="detail-value">${Utils.formatDate(consultant.createdAt)}</div>
                </div>
            </div>
        </div>

        ${consultant.specialization && consultant.specialization.length > 0 ? `
            <div class="detail-section">
                <h3>Specialization</h3>
                <div class="specialization-tags">
                    ${consultant.specialization.map(spec => 
                        `<span class="specialization-tag">${spec}</span>`
                    ).join('')}
                </div>
            </div>
        ` : ''}

        <div class="detail-section">
            <h3>Performance Metrics</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Total Students</div>
                    <div class="detail-value">${consultant.performance?.totalStudents || 0}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Active Students</div>
                    <div class="detail-value">${consultant.performance?.activeStudents || 0}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Successful Applications</div>
                    <div class="detail-value">${consultant.performance?.successfulApplications || 0}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Avg Response Time</div>
                    <div class="detail-value">${consultant.performance?.averageResponseTime || 0}h</div>
                </div>
            </div>
        </div>

        <div class="detail-section">
            <h3>Assigned Students (${students.length})</h3>
            ${students.length > 0 ? `
                <div style="max-height: 300px; overflow-y: auto;">
                    ${students.map(student => `
                        <div style="padding: 0.75rem; background-color: var(--light-color); border-radius: var(--border-radius); margin-bottom: 0.5rem;">
                            <strong>${student.firstName} ${student.lastName}</strong><br>
                            <small style="color: var(--text-secondary);">${student.email}</small>
                        </div>
                    `).join('')}
                </div>
            ` : '<p style="color: var(--text-secondary);">No students assigned</p>'}
        </div>
    `;

    document.getElementById('consultantDetailsContent').innerHTML = content;
    document.getElementById('viewConsultantModal').classList.remove('hidden');
};

window.assignStudents = function(consultantId) {
    const consultant = allConsultants.find(c => c.id === consultantId);
    if (!consultant) return;

    document.getElementById('assignConsultantName').value = `${consultant.firstName} ${consultant.lastName}`;
    
    
    const allStudents = DB.getAll('students');
    const assignedStudentIds = consultant.assignedStudents || [];

    const listEl = document.getElementById('studentsAssignmentList');
    listEl.innerHTML = allStudents.map(student => `
        <div class="student-checkbox">
            <input type="checkbox" 
                   id="student-${student.id}" 
                   value="${student.id}"
                   ${assignedStudentIds.includes(student.id) ? 'checked' : ''}>
            <div class="student-checkbox-info">
                <div class="student-checkbox-name">${student.firstName} ${student.lastName}</div>
                <div class="student-checkbox-email">${student.email}</div>
            </div>
        </div>
    `).join('');

    
    document.getElementById('assignStudentsForm').dataset.consultantId = consultantId;
    
    document.getElementById('assignStudentsModal').classList.remove('hidden');
};

async function handleConsultantSubmit(e) {
    e.preventDefault();

    
    const specializations = Array.from(
        document.querySelectorAll('#specializationSelector input[type="checkbox"]:checked')
    ).map(cb => cb.value);

    const formData = {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        experience: parseInt(document.getElementById('experience').value) || 0,
        specialization: specializations,
        availability: document.getElementById('availability').value
    };

    
    const password = document.getElementById('password').value;
    if (password) {
        formData.password = password;
    }

    try {
        if (isEditMode && currentConsultantId) {
            
            await API.consultants.update(currentConsultantId, formData);
            
            
            if (password) {
                const consultant = DB.getById('consultants', currentConsultantId);
                DB.update('users', consultant.userId, { password: password });
            }
            
            Utils.showMessage('message', 'Consultant updated successfully', 'success');
        } else {
            
            await API.consultants.create(formData);
            Utils.showMessage('message', 'Consultant created successfully', 'success');
        }

        document.getElementById('consultantModal').classList.add('hidden');
        await loadConsultants();
        displayConsultants(allConsultants);

    } catch (error) {
        console.error('Error saving consultant:', error);
        Utils.showMessage('message', error.message || 'Error saving consultant', 'error');
    }
}

document.getElementById('assignStudentsForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();

    const consultantId = this.dataset.consultantId;
    const selectedStudentIds = Array.from(
        document.querySelectorAll('#studentsAssignmentList input[type="checkbox"]:checked')
    ).map(cb => cb.value);

    try {
        const consultant = DB.getById('consultants', consultantId);
        
        
        consultant.assignedStudents = selectedStudentIds;
        consultant.performance.totalStudents = selectedStudentIds.length;
        consultant.performance.activeStudents = selectedStudentIds.filter(id => {
            const student = DB.getById('students', id);
            return student && student.status === 'active';
        }).length;
        
        DB.update('consultants', consultantId, consultant);

        
        const allStudents = DB.getAll('students');
        allStudents.forEach(student => {
            if (selectedStudentIds.includes(student.id)) {
                if (student.assignedConsultant !== consultantId) {
                    DB.update('students', student.id, { assignedConsultant: consultantId });
                }
            } else if (student.assignedConsultant === consultantId) {
                DB.update('students', student.id, { assignedConsultant: null });
            }
        });

        Utils.showMessage('message', 'Students assigned successfully', 'success');
        document.getElementById('assignStudentsModal').classList.add('hidden');
        
        await loadConsultants();
        displayConsultants(allConsultants);

    } catch (error) {
        console.error('Error assigning students:', error);
        Utils.showMessage('message', 'Error assigning students', 'error');
    }
});

function setupModalClosers() {
    document.getElementById('closeModal').addEventListener('click', () => {
        document.getElementById('consultantModal').classList.add('hidden');
    });

    document.getElementById('closeViewModal').addEventListener('click', () => {
        document.getElementById('viewConsultantModal').classList.add('hidden');
    });

    document.getElementById('closeAssignModal').addEventListener('click', () => {
        document.getElementById('assignStudentsModal').classList.add('hidden');
    });
}