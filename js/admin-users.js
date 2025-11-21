
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let allStudents = [];
let filteredStudents = [];
let selectedStudents = [];
let currentPage = 1;
let itemsPerPage = 10;

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('admin')) {
        return;
    }

    await loadStudents();
    setupEventListeners();
    displayStudents();
    updateStats();
    console.log('✅ Admin Users Page Loaded');
});

async function loadStudents() {
    try {
        allStudents = await API.students.getAll();
        filteredStudents = [...allStudents];
    } catch (error) {
        console.error('Error loading students:', error);
        Utils.showMessage('message', 'Error loading students', 'error');
    }
}

function setupEventListeners() {
    
    document.getElementById('searchInput').addEventListener('input', filterStudents);

    
    document.getElementById('countryFilter').addEventListener('change', filterStudents);
    document.getElementById('statusFilter').addEventListener('change', filterStudents);

    
    document.getElementById('resetFilters').addEventListener('click', () => {
        document.getElementById('searchInput').value = '';
        document.getElementById('countryFilter').value = '';
        document.getElementById('statusFilter').value = '';
        filteredStudents = [...allStudents];
        displayStudents();
        updateStats();
    });

    
    document.getElementById('selectAll').addEventListener('change', handleSelectAll);

    
    document.getElementById('bulkAssignBtn').addEventListener('click', openBulkAssignModal);

    
    document.getElementById('exportBtn').addEventListener('click', exportStudents);

    
    setupModalClosers();

    
    document.getElementById('prevBtn').addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            displayStudents();
        }
    });

    document.getElementById('nextBtn').addEventListener('click', () => {
        const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            displayStudents();
        }
    });

    
    document.getElementById('assignConsultantForm').addEventListener('submit', handleAssignConsultant);
    document.getElementById('changeStatusForm').addEventListener('submit', handleChangeStatus);

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function filterStudents() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const countryFilter = document.getElementById('countryFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;

    filteredStudents = allStudents.filter(student => {
        const matchesSearch = !searchTerm || 
            student.firstName.toLowerCase().includes(searchTerm) ||
            student.lastName.toLowerCase().includes(searchTerm) ||
            student.email.toLowerCase().includes(searchTerm);

        const matchesCountry = !countryFilter || student.country === countryFilter;
        const matchesStatus = !statusFilter || student.status === statusFilter;

        return matchesSearch && matchesCountry && matchesStatus;
    });

    currentPage = 1;
    displayStudents();
    updateStats();
}

function updateStats() {
    const total = allStudents.length;
    const active = allStudents.filter(s => s.status === 'active').length;
    const inactive = allStudents.filter(s => s.status === 'inactive').length;
    const unassigned = allStudents.filter(s => !s.assignedConsultant).length;

    document.getElementById('totalUsers').textContent = total;
    document.getElementById('activeUsers').textContent = active;
    document.getElementById('inactiveUsers').textContent = inactive;
    document.getElementById('unassignedUsers').textContent = unassigned;
}

function displayStudents() {
    const tbody = document.getElementById('usersTableBody');
    
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedStudents = filteredStudents.slice(startIndex, endIndex);

    if (paginatedStudents.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 3rem; color: var(--text-secondary);">
                    No students found
                </td>
            </tr>
        `;
        updatePaginationInfo();
        return;
    }

    tbody.innerHTML = paginatedStudents.map(student => {
        const consultant = student.assignedConsultant 
            ? DB.getById('consultants', student.assignedConsultant)
            : null;

        const applications = DB.getByField('applications', 'studentId', student.id);
        const user = DB.getById('users', student.userId);

        return `
            <tr>
                <td><input type="checkbox" class="student-checkbox" data-student-id="${student.id}"></td>
                <td>
                    <div class="user-cell">
                        <div class="user-avatar">
                            ${student.firstName.charAt(0)}${student.lastName.charAt(0)}
                        </div>
                        <div class="user-info">
                            <div class="user-name">${student.firstName} ${student.lastName}</div>
                            <div class="user-email">${student.email}</div>
                        </div>
                    </div>
                </td>
                <td>${student.country || 'N/A'}</td>
                <td>
                    ${consultant 
                        ? `${consultant.firstName} ${consultant.lastName}`
                        : '<span style="color: var(--text-secondary);">Unassigned</span>'
                    }
                </td>
                <td>${applications.length}</td>
                <td>
                    <span class="status-badge ${user?.isActive ? 'active' : 'inactive'}">
                        <span class="status-indicator"></span>
                        ${user?.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>${Utils.formatDate(student.createdAt)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon btn-primary" onclick="viewStudent('${student.id}')" title="View">
                            👁️
                        </button>
                        <button class="btn-icon btn-secondary" onclick="assignConsultant('${student.id}')" title="Assign">
                            👨‍💼
                        </button>
                        <button class="btn-icon btn-warning" onclick="changeStatus('${student.id}')" title="Status">
                            🔄
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    
    document.querySelectorAll('.student-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', handleCheckboxChange);
    });

    updatePaginationInfo();
}

function updatePaginationInfo() {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, filteredStudents.length);
    
    document.getElementById('showingStart').textContent = filteredStudents.length > 0 ? startIndex + 1 : 0;
    document.getElementById('showingEnd').textContent = endIndex;
    document.getElementById('totalCount').textContent = filteredStudents.length;

    
    document.getElementById('prevBtn').disabled = currentPage === 1;
    document.getElementById('nextBtn').disabled = currentPage >= Math.ceil(filteredStudents.length / itemsPerPage);
}

function handleSelectAll(e) {
    const checkboxes = document.querySelectorAll('.student-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = e.target.checked;
    });
    updateSelectedStudents();
}

function handleCheckboxChange() {
    updateSelectedStudents();
    
    
    const allCheckboxes = document.querySelectorAll('.student-checkbox');
    const checkedCheckboxes = document.querySelectorAll('.student-checkbox:checked');
    document.getElementById('selectAll').checked = allCheckboxes.length === checkedCheckboxes.length;
}

function updateSelectedStudents() {
    const checkedCheckboxes = document.querySelectorAll('.student-checkbox:checked');
    selectedStudents = Array.from(checkedCheckboxes).map(cb => cb.dataset.studentId);
    
    
    document.getElementById('bulkAssignBtn').disabled = selectedStudents.length === 0;
}

window.viewStudent = function(studentId) {
    const student = allStudents.find(s => s.id === studentId);
    if (!student) return;

    const consultant = student.assignedConsultant 
        ? DB.getById('consultants', student.assignedConsultant)
        : null;

    const applications = DB.getByField('applications', 'studentId', student.id);

    const content = `
        <div class="user-detail-grid">
            <div>
                <h4>Personal Information</h4>
                <div class="detail-grid">
                    <div class="detail-item">
                        <div class="detail-label">Name</div>
                        <div class="detail-value">${student.firstName} ${student.lastName}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Email</div>
                        <div class="detail-value">${student.email}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Phone</div>
                        <div class="detail-value">${student.phone || 'N/A'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Country</div>
                        <div class="detail-value">${student.country || 'N/A'}</div>
                    </div>
                </div>
            </div>
            <div>
                <h4>Consultant</h4>
                <div class="detail-item">
                    <div class="detail-value">
                        ${consultant 
                            ? `${consultant.firstName} ${consultant.lastName}`
                            : '<span style="color: var(--text-secondary);">Not assigned</span>'
                        }
                    </div>
                </div>
                <h4 style="margin-top: 1rem;">Statistics</h4>
                <div class="detail-grid">
                    <div class="detail-item">
                        <div class="detail-label">Applications</div>
                        <div class="detail-value">${applications.length}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Accepted</div>
                        <div class="detail-value">${applications.filter(a => a.status === 'Accepted').length}</div>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('userDetailContent').innerHTML = content;
    document.getElementById('userDetailModal').classList.remove('hidden');
};

window.assignConsultant = function(studentId) {
    selectedStudents = [studentId];
    openAssignConsultantModal();
};

function openBulkAssignModal() {
    if (selectedStudents.length === 0) {
        Utils.showMessage('message', 'Please select students first', 'error');
        return;
    }
    openAssignConsultantModal();
}

function openAssignConsultantModal() {
    const consultants = DB.getAll('consultants');
    
    
    const studentsHtml = selectedStudents.map(id => {
        const student = allStudents.find(s => s.id === id);
        return `<div>${student.firstName} ${student.lastName}</div>`;
    }).join('');
    
    document.getElementById('selectedStudents').innerHTML = studentsHtml;

    
    const consultantList = document.getElementById('consultantList');
    consultantList.innerHTML = consultants.map(consultant => `
        <div class="consultant-option">
            <input type="radio" name="consultant" value="${consultant.id}" id="consultant-${consultant.id}">
            <label for="consultant-${consultant.id}">
                <div class="consultant-option-header">
                    <div class="consultant-option-avatar">
                        ${consultant.firstName.charAt(0)}${consultant.lastName.charAt(0)}
                    </div>
                    <div class="consultant-option-info">
                        <h4>${consultant.firstName} ${consultant.lastName}</h4>
                        <p>📧 ${consultant.email}</p>
                        <p>Students: ${consultant.assignedStudents?.length || 0} • Specialization: ${consultant.specialization?.join(', ') || 'N/A'}</p>
                    </div>
                </div>
            </label>
        </div>
    `).join('');

    document.getElementById('assignConsultantModal').classList.remove('hidden');
}

window.changeStatus = function(studentId) {
    const student = allStudents.find(s => s.id === studentId);
    if (!student) return;

    const user = DB.getById('users', student.userId);
    
    document.getElementById('statusStudentName').value = `${student.firstName} ${student.lastName}`;
    document.getElementById('newStatus').value = user.isActive ? 'active' : 'inactive';
    
    
    document.getElementById('changeStatusForm').dataset.studentId = student.id;
    document.getElementById('changeStatusForm').dataset.userId = student.userId;
    
    document.getElementById('changeStatusModal').classList.remove('hidden');
};

async function handleAssignConsultant(e) {
    e.preventDefault();

    const selectedConsultant = document.querySelector('input[name="consultant"]:checked');
    if (!selectedConsultant) {
        Utils.showMessage('message', 'Please select a consultant', 'error');
        return;
    }

    const consultantId = selectedConsultant.value;

    try {
        for (const studentId of selectedStudents) {
            await API.students.assignConsultant(studentId, consultantId);
        }

        Utils.showMessage('message', 'Consultant assigned successfully', 'success');
        document.getElementById('assignConsultantModal').classList.add('hidden');
        
        await loadStudents();
        displayStudents();
        updateStats();
        
        selectedStudents = [];
        document.getElementById('selectAll').checked = false;

    } catch (error) {
        console.error('Error assigning consultant:', error);
        Utils.showMessage('message', 'Error assigning consultant', 'error');
    }
}

async function handleChangeStatus(e) {
    e.preventDefault();

    const userId = e.target.dataset.userId;
    const newStatus = document.getElementById('newStatus').value;
    const isActive = newStatus === 'active';

    try {
        DB.update('users', userId, { isActive });
        
        Utils.showMessage('message', 'Student status updated successfully', 'success');
        document.getElementById('changeStatusModal').classList.add('hidden');
        
        await loadStudents();
        displayStudents();
        updateStats();

    } catch (error) {
        console.error('Error updating status:', error);
        Utils.showMessage('message', 'Error updating student status', 'error');
    }
}

function exportStudents() {
    const data = filteredStudents.map(student => {
        const consultant = student.assignedConsultant 
            ? DB.getById('consultants', student.assignedConsultant)
            : null;
        
        return {
            'First Name': student.firstName,
            'Last Name': student.lastName,
            'Email': student.email,
            'Phone': student.phone || 'N/A',
            'Country': student.country || 'N/A',
            'Consultant': consultant ? `${consultant.firstName} ${consultant.lastName}` : 'Unassigned',
            'Status': student.status,
            'Joined': Utils.formatDate(student.createdAt)
        };
    });

    const csv = convertToCSV(data);
    downloadCSV(csv, 'students-export.csv');
    
    Utils.showMessage('message', 'Students data exported successfully', 'success');
}

function convertToCSV(data) {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const rows = data.map(row => 
        headers.map(header => JSON.stringify(row[header] || '')).join(',')
    );
    
    return [headers.join(','), ...rows].join('\n');
}

function downloadCSV(csv, filename) {
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
}

function setupModalClosers() {
    document.getElementById('closeUserDetailModal').addEventListener('click', () => {
        document.getElementById('userDetailModal').classList.add('hidden');
    });

    document.getElementById('closeAssignModal').addEventListener('click', () => {
        document.getElementById('assignConsultantModal').classList.add('hidden');
    });

    document.getElementById('closeStatusModal').addEventListener('click', () => {
        document.getElementById('changeStatusModal').classList.add('hidden');
    });
}