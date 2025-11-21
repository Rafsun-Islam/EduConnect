
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let currentConsultant = null;

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('consultant')) {
        return;
    }

    await loadDashboardData();
    setupEventListeners();
    console.log('✅ Consultant Dashboard Loaded');
});

async function loadDashboardData() {
    try {
        const user = Auth.getCurrentUser();
        currentConsultant = DB.findOne('consultants', { userId: user.user.id });

        if (!currentConsultant) {
            Utils.showMessage('message', 'Consultant profile not found', 'error');
            return;
        }

        
        await loadStatistics();

        
        await loadRecentActivities();

        
        await loadPendingTasks();

        
        loadPerformanceMetrics();

    } catch (error) {
        console.error('Error loading dashboard:', error);
        Utils.showMessage('message', 'Error loading dashboard data', 'error');
    }
}

async function loadStatistics() {
    try {
        const students = currentConsultant.assignedStudents || [];
        const applications = await API.applications.getAll({ consultantId: currentConsultant.id });
        const inquiries = await API.inquiries.getAll({ consultantId: currentConsultant.id });

        const activeApplications = applications.filter(app => 
            app.status === 'Submitted' || app.status === 'Processing'
        ).length;

        const pendingInquiries = inquiries.filter(inq => 
            inq.status === 'Pending' || inq.status === 'In Progress'
        ).length;

        const acceptedApps = applications.filter(app => app.status === 'Accepted').length;
        const successRate = applications.length > 0 
            ? ((acceptedApps / applications.length) * 100).toFixed(0)
            : 0;

        document.getElementById('totalStudents').textContent = students.length;
        document.getElementById('activeApplications').textContent = activeApplications;
        document.getElementById('pendingInquiries').textContent = pendingInquiries;
        document.getElementById('successRate').textContent = `${successRate}%`;

    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

async function loadRecentActivities() {
    try {
        const applications = await API.applications.getAll({ consultantId: currentConsultant.id });
        const inquiries = await API.inquiries.getAll({ consultantId: currentConsultant.id });

        
        const activities = [
            ...applications.slice(0, 3).map(app => ({
                type: 'application',
                title: 'New Application',
                description: `${app.student.firstName} ${app.student.lastName} applied to ${app.university.name}`,
                date: app.createdAt,
                icon: '📝'
            })),
            ...inquiries.slice(0, 3).map(inq => ({
                type: 'inquiry',
                title: 'New Inquiry',
                description: `${inq.student.firstName} ${inq.student.lastName}: ${inq.subject}`,
                date: inq.createdAt,
                icon: '💬'
            }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

        const listEl = document.getElementById('activitiesList');

        if (activities.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <p>No recent activities</p>
                </div>
            `;
            return;
        }

        listEl.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon">${activity.icon}</div>
                <div class="activity-content">
                    <div class="activity-title">${activity.title}</div>
                    <div class="activity-description">${activity.description}</div>
                    <div class="activity-time">${Utils.formatDate(activity.date)}</div>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Error loading activities:', error);
    }
}

async function loadPendingTasks() {
    try {
        const inquiries = await API.inquiries.getAll({ 
            consultantId: currentConsultant.id,
            status: 'Pending'
        });

        const applications = await API.applications.getAll({ consultantId: currentConsultant.id });
        const processingApps = applications.filter(app => app.status === 'Processing');

        const tasks = [
            ...inquiries.map(inq => ({
                title: 'Respond to Inquiry',
                description: `${inq.student.firstName} ${inq.student.lastName}: ${inq.subject}`,
                priority: inq.priority.toLowerCase(),
                student: `${inq.student.firstName} ${inq.student.lastName}`
            })),
            ...processingApps.slice(0, 2).map(app => ({
                title: 'Update Application',
                description: `${app.student.firstName}'s application to ${app.university.name}`,
                priority: 'medium',
                student: `${app.student.firstName} ${app.student.lastName}`
            }))
        ].slice(0, 5);

        const listEl = document.getElementById('tasksList');

        if (tasks.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">✅</div>
                    <p>All caught up!</p>
                </div>
            `;
            return;
        }

        listEl.innerHTML = tasks.map(task => `
            <div class="task-item ${task.priority}">
                <div class="task-header">
                    <div class="task-title">${task.title}</div>
                    <span class="badge badge-${task.priority}">${task.priority}</span>
                </div>
                <div class="task-description">${task.description}</div>
                <div class="task-meta">
                    <span>👤 ${task.student}</span>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Error loading tasks:', error);
    }
}

function loadPerformanceMetrics() {
    document.getElementById('avgResponseTime').textContent = 
        `${currentConsultant.performance.averageResponseTime || 2}h`;
    document.getElementById('successfulApps').textContent = 
        currentConsultant.performance.successfulApplications || 0;
}

function setupEventListeners() {
    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}