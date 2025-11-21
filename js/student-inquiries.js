
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let currentStudent = null;
let allInquiries = [];

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('student')) {
        return;
    }

    await loadInquiries();
    setupEventListeners();
    displayInquiries(allInquiries);
    console.log('✅ Student Inquiries Page Loaded');
});

async function loadInquiries() {
    try {
        const user = Auth.getCurrentUser();
        currentStudent = DB.findOne('students', { userId: user.user.id });

        if (!currentStudent) {
            Utils.showMessage('message', 'Student profile not found', 'error');
            return;
        }

        allInquiries = await API.inquiries.getAll({ studentId: currentStudent.id });
        allInquiries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    } catch (error) {
        console.error('Error loading inquiries:', error);
        Utils.showMessage('message', 'Error loading inquiries', 'error');
    }
}

function setupEventListeners() {
    
    document.getElementById('newInquiryBtn').addEventListener('click', showInquiryForm);

    
    document.getElementById('cancelInquiryBtn').addEventListener('click', hideInquiryForm);

    
    document.getElementById('inquiryForm').addEventListener('submit', handleInquirySubmit);

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function showInquiryForm() {
    document.getElementById('inquiryFormCard').classList.remove('hidden');
    document.getElementById('inquiryForm').reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function hideInquiryForm() {
    document.getElementById('inquiryFormCard').classList.add('hidden');
}

async function handleInquirySubmit(e) {
    e.preventDefault();

    const formData = {
        studentId: currentStudent.id,
        consultantId: currentStudent.assignedConsultant,
        subject: document.getElementById('subject').value.trim(),
        category: document.getElementById('category').value,
        message: document.getElementById('message').value.trim(),
        priority: 'Medium',
        status: 'Pending',
        responses: []
    };

    try {
        await API.inquiries.create(formData);
        Utils.showMessage('message', 'Inquiry submitted successfully!', 'success');
        
        hideInquiryForm();
        await loadInquiries();
        displayInquiries(allInquiries);

    } catch (error) {
        console.error('Error submitting inquiry:', error);
        Utils.showMessage('message', 'Error submitting inquiry', 'error');
    }
}

function displayInquiries(inquiries) {
    const listEl = document.getElementById('inquiriesList');
    const emptyState = document.getElementById('emptyState');

    if (inquiries.length === 0) {
        listEl.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    listEl.innerHTML = inquiries.map(inq => `
        <div class="inquiry-card ${inq.status.toLowerCase().replace(' ', '-')}">
            <div class="inquiry-header">
                <div class="inquiry-header-top">
                    <span class="inquiry-number">${inq.inquiryNumber}</span>
                    <div class="inquiry-meta">
                        <span class="badge ${Utils.getStatusClass(inq.status)}">${inq.status}</span>
                        <span class="badge badge-secondary">${inq.category}</span>
                    </div>
                </div>
                <h3 class="inquiry-subject">${inq.subject}</h3>
                <p class="inquiry-date">📅 ${Utils.formatDate(inq.createdAt)}</p>
            </div>
            <div class="inquiry-body">
                <p class="inquiry-message">${inq.message}</p>

                ${inq.responses && inq.responses.length > 0 ? `
                    <div class="responses-section">
                        <h4 class="responses-title">Responses (${inq.responses.length})</h4>
                        ${inq.responses.map(response => {
                            const author = DB.getById('users', response.author);
                            const authorName = author ? author.email : 'Consultant';
                            return `
                                <div class="response-item">
                                    <div class="response-header">
                                        <span class="response-author">👤 ${authorName}</span>
                                        <span class="response-date">${Utils.formatDate(response.createdAt)}</span>
                                    </div>
                                    <p class="response-message">${response.message}</p>
                                </div>
                            `;
                        }).join('')}
                    </div>
                ` : `
                    <div class="no-responses">
                        <p>No responses yet. Your consultant will respond soon.</p>
                    </div>
                `}
            </div>
            <div class="inquiry-footer">
                <span style="color: var(--text-secondary); font-size: 0.875rem;">
                    ${inq.consultant ? `Assigned to: ${inq.consultant.firstName} ${inq.consultant.lastName}` : 'Awaiting assignment'}
                </span>
            </div>
        </div>
    `).join('');
}