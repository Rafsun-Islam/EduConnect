
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let currentConsultant = null;
let allApplications = [];
let filteredApplications = [];
let currentApplicationId = null;

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('consultant')) {
        return;
    }

    await loadApplications();
    setupEventListeners();
    displayApplications(filteredApplications);
    updateSummary();
    populateFilters();
    console.log('✅ Consultant Applications Page Loaded');
});

async function loadApplications() {
    try {
        const user = Auth.getCurrentUser();
        currentConsultant = DB.findOne('consultants', { userId: user.user.id });

        if (!currentConsultant) {
            Utils.showMessage('message', 'Consultant profile not found', 'error');
            return;
        }

        allApplications = await API.applications.getAll({ consultantId: currentConsultant.id });
        filteredApplications = [...allApplications];

    } catch (error) {
        console.error('Error loading applications:', error);
        Utils.showMessage('message', 'Error loading applications', 'error');
    }
}

function setupEventListeners() {
    
    document.getElementById('searchInput').addEventListener('input', filterApplications);

    
    document.getElementById('statusFilter').addEventListener('change', filterApplications);
    document.getElementById('studentFilter').addEventListener('change', filterApplications);
    document.getElementById('universityFilter').addEventListener('change', filterApplications);

    
    document.getElementById('resetFilters').addEventListener('click', () => {
        document.getElementById('searchInput').value = '';
        document.getElementById('statusFilter').value = '';
        document.getElementById('studentFilter').value = '';
        document.getElementById('universityFilter').value = '';
        filteredApplications = [...allApplications];
        displayApplications(filteredApplications);
        updateSummary();
    });

    
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('updateStatusModal').addEventListener('click', (e) => {
        if (e.target.id === 'updateStatusModal') closeModal();
    });

    
    document.getElementById('updateStatusForm').addEventListener('submit', handleStatusUpdate);

    
    document.querySelectorAll('.status-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.status-option').forEach(o => o.classList.remove('selected'));
            this.classList.add('selected');
            this.querySelector('input[type="radio"]').checked = true;
        });
    });

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function populateFilters() {
    
    const studentFilter = document.getElementById('studentFilter');
    const students = [...new Set(allApplications.map(app => app.student))];
    students.forEach(student => {
        const option = document.createElement('option');
        option.value = student.id;
        option.textContent = `${student.firstName} ${student.lastName}`;
        studentFilter.appendChild(option);
    });

    
    const universityFilter = document.getElementById('universityFilter');
    const universities = [...new Set(allApplications.map(app => app.university))];
    universities.forEach(university => {
        const option = document.createElement('option');
        option.value = university.id;
        option.textContent = university.name;
        universityFilter.appendChild(option);
    });
}

function filterApplications() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    const studentFilter = document.getElementById('studentFilter').value;
    const universityFilter = document.getElementById('universityFilter').value;

    filteredApplications = allApplications.filter(app => {
        const matchesSearch = !searchTerm || 
            app.student.firstName.toLowerCase().includes(searchTerm) ||
            app.student.lastName.toLowerCase().includes(searchTerm) ||
            app.university.name.toLowerCase().includes(searchTerm) ||
            app.course.name.toLowerCase().includes(searchTerm);

        const matchesStatus = !statusFilter || app.status === statusFilter;
        const matchesStudent = !studentFilter || app.student.id === studentFilter;
        const matchesUniversity = !universityFilter || app.university.id === universityFilter;

        return matchesSearch && matchesStatus && matchesStudent && matchesUniversity;
    });

    displayApplications(filteredApplications);
    updateSummary();
}

function updateSummary() {
    const counts = {
        draft: filteredApplications.filter(app => app.status === 'Draft').length,
        processing: filteredApplications.filter(app => app.status === 'Processing' || app.status === 'Submitted').length,
        accepted: filteredApplications.filter(app => app.status === 'Accepted').length,
        rejected: filteredApplications.filter(app => app.status === 'Rejected').length
    };

    document.getElementById('draftCount').textContent = counts.draft;
    document.getElementById('processingCount').textContent = counts.processing;
    document.getElementById('acceptedCount').textContent = counts.accepted;
    document.getElementById('rejectedCount').textContent = counts.rejected;
}

function displayApplications(applications) {
    const tbody = document.getElementById('applicationsTableBody');

    if (applications.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 3rem; color: var(--text-secondary);">
                    No applications found
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = applications.map(app => `
        <tr>
            <td>
                <div class="student-cell">
                    <div class="student-avatar-small">
                        ${app.student.firstName.charAt(0)}${app.student.lastName.charAt(0)}
                    </div>
                    <div class="student-info-small">
                        <div class="student-name-small">${app.student.firstName} ${app.student.lastName}</div>
                        <div class="student-email-small">${app.student.email}</div>
                    </div>
                </div>
            </td>
            <td>
                <div class="course-cell">
                    <h4>${app.university.name}</h4>
                    <p>${app.course.name} (${app.course.degree})</p>
                </div>
            </td>
            <td>
                <span class="badge ${Utils.getStatusClass(app.status)}">${app.status}</span>
            </td>
            <td>${Utils.formatDate(app.createdAt)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-primary" onclick="updateStatus('${app.id}')">
                        Update
                    </button>
                    <button class="btn btn-secondary" onclick="viewApplication('${app.id}')">
                        View
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

window.updateStatus = function(appId) {
    currentApplicationId = appId;
    const app = allApplications.find(a => a.id === appId);
    
    if (!app) return;

    document.getElementById('applicationNumber').value = app.applicationNumber;
    
    
    document.querySelectorAll('.status-option').forEach(o => o.classList.remove('selected'));
    document.querySelectorAll('input[name="status"]').forEach(r => r.checked = false);
    
    
    const currentStatusRadio = document.getElementById(`status${app.status.replace(' ', '')}`);
    if (currentStatusRadio) {
        currentStatusRadio.checked = true;
        currentStatusRadio.closest('.status-option').classList.add('selected');
    }

    document.getElementById('statusNote').value = '';
    document.getElementById('updateStatusModal').classList.remove('hidden');
};

window.viewApplication = function(appId) {
    const app = allApplications.find(a => a.id === appId);
    if (!app) return;

    alert(`Application Details:\n\nStudent: ${app.student.firstName} ${app.student.lastName}\nUniversity: ${app.university.name}\nCourse: ${app.course.name}\nStatus: ${app.status}\nApplication Number: ${app.applicationNumber}`);
};

async function handleStatusUpdate(e) {
    e.preventDefault();

    const selectedStatus = document.querySelector('input[name="status"]:checked');
    if (!selectedStatus) {
        Utils.showMessage('message', 'Please select a status', 'error');
        return;
    }

    const newStatus = selectedStatus.value;
    const note = document.getElementById('statusNote').value.trim();

    try {
        await API.applications.updateStatus(currentApplicationId, newStatus, note);
        Utils.showMessage('message', 'Application status updated successfully', 'success');
        
        closeModal();
        await loadApplications();
        displayApplications(filteredApplications);
        updateSummary();

    } catch (error) {
        console.error('Error updating status:', error);
        Utils.showMessage('message', 'Error updating application status', 'error');
    }
}

function closeModal() {
    document.getElementById('updateStatusModal').classList.add('hidden');
    currentApplicationId = null;
}