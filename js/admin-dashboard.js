
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('admin')) {
        return;
    }

    await loadDashboardData();
    setupEventListeners();
    console.log('✅ Admin Dashboard Loaded');
});

async function loadDashboardData() {
    try {
        
        loadStatistics();

        
        await loadRecentActivities();

        
        loadQuickStats();

    } catch (error) {
        console.error('Error loading dashboard:', error);
        Utils.showMessage('message', 'Error loading dashboard data', 'error');
    }
}

function loadStatistics() {
    const students = DB.getAll('students');
    const consultants = DB.getAll('consultants');
    const applications = DB.getAll('applications');
    const universities = DB.getAll('universities');

    document.getElementById('totalStudents').textContent = students.length;
    document.getElementById('totalConsultants').textContent = consultants.length;
    document.getElementById('totalApplications').textContent = applications.length;
    document.getElementById('totalUniversities').textContent = universities.length;
}

async function loadRecentActivities() {
    try {
        const students = DB.getAll('students');
        const applications = DB.getAll('applications');
        const consultants = DB.getAll('consultants');

        
        const recentStudents = students
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 3);

        const recentApplications = applications
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 3);

        const recentConsultants = consultants
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 2);

        
        const activities = [
            ...recentStudents.map(student => ({
                type: 'student',
                title: 'New Student Registration',
                description: `${student.firstName} ${student.lastName} registered`,
                date: student.createdAt,
                icon: '👥'
            })),
            ...recentApplications.map(app => {
                const student = DB.getById('students', app.studentId);
                const university = DB.getById('universities', app.universityId);
                return {
                    type: 'application',
                    title: 'New Application',
                    description: `${student?.firstName || 'Student'} applied to ${university?.name || 'University'}`,
                    date: app.createdAt,
                    icon: '📝'
                };
            }),
            ...recentConsultants.map(consultant => ({
                type: 'consultant',
                title: 'New Consultant',
                description: `${consultant.firstName} ${consultant.lastName} joined`,
                date: consultant.createdAt,
                icon: '👨‍💼'
            }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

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
            <div class="activity-item ${activity.type}">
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

function loadQuickStats() {
    const applications = DB.getAll('applications');
    
    const acceptedApps = applications.filter(app => app.status === 'Accepted').length;
    const successRate = applications.length > 0 
        ? ((acceptedApps / applications.length) * 100).toFixed(0)
        : 0;

    const activeApps = applications.filter(app => 
        app.status === 'Processing' || app.status === 'Submitted'
    ).length;

    document.getElementById('successRate').textContent = `${successRate}%`;
    document.getElementById('activeApps').textContent = activeApps;
}

function setupEventListeners() {
    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}