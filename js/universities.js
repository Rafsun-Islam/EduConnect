
import { DB } from './storage.js';
import { API } from './api.js';
import { Auth } from './auth.js';
import { Utils } from './common.js';

let allUniversities = [];
let allCourses = [];
let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    
    currentUser = Auth.getCurrentUser();
    
    if (currentUser) {
        console.log('✅ User logged in:', currentUser.user.email);
        updateNavbarForLoggedInUser();
    } else {
        console.log('ℹ️ User not logged in (viewing as guest)');
    }

    await loadData();
    setupEventListeners();
    displayUniversities(allUniversities);
    console.log('✅ Universities Page Loaded');
});

async function loadData() {
    allUniversities = await API.universities.getAll({ isActive: true });
    allCourses = await API.courses.getAll({ isActive: true });
}

function updateNavbarForLoggedInUser() {
    const navMenu = document.querySelector('.nav-menu');
    if (!navMenu) return;

    
    if (document.getElementById('userGreeting')) return;

    
    const loginLink = Array.from(navMenu.querySelectorAll('a')).find(a => a.getAttribute('href') === 'login.html');
    const registerLink = Array.from(navMenu.querySelectorAll('a')).find(a => a.getAttribute('href') === 'register.html');
    
    if (loginLink) loginLink.parentElement.style.display = 'none';
    if (registerLink) registerLink.parentElement.style.display = 'none';

    
    const userGreetingLi = document.createElement('li');
    userGreetingLi.id = 'userGreeting';
    userGreetingLi.innerHTML = `
        <a href="#" style="pointer-events: none; color: var(--primary-color); font-weight: 600;">
            👤 ${currentUser.profile?.firstName || currentUser.user.email.split('@')[0]}
        </a>
    `;
    navMenu.appendChild(userGreetingLi);

    
    let dashboardUrl = '';
    let dashboardText = 'Dashboard';
    
    switch (currentUser.user.role) {
        case 'student':
            dashboardUrl = 'student/dashboard.html';
            dashboardText = '📊 Dashboard';
            break;
        case 'consultant':
            dashboardUrl = 'consultant/dashboard.html';
            dashboardText = '📊 Dashboard';
            break;
        case 'admin':
            dashboardUrl = 'admin/dashboard.html';
            dashboardText = '⚙️ Admin';
            break;
    }
    
    if (dashboardUrl) {
        const dashboardLi = document.createElement('li');
        dashboardLi.innerHTML = `<a href="${dashboardUrl}" class="btn btn-primary btn-small">${dashboardText}</a>`;
        navMenu.appendChild(dashboardLi);
    }

    
    const logoutLi = document.createElement('li');
    logoutLi.innerHTML = `<a href="#" id="logoutBtnNav" class="btn btn-danger btn-small">Logout</a>`;
    navMenu.appendChild(logoutLi);

    
    document.getElementById('logoutBtnNav').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function setupEventListeners() {
    
    document.getElementById('searchInput').addEventListener('input', filterUniversities);

    
    document.getElementById('countryFilter').addEventListener('change', filterUniversities);
    
    const degreeFilter = document.getElementById('degreeFilter');
    if (degreeFilter) {
        degreeFilter.addEventListener('change', filterUniversities);
    }

    
    document.getElementById('resetFilters').addEventListener('click', () => {
        document.getElementById('searchInput').value = '';
        document.getElementById('countryFilter').value = '';
        if (degreeFilter) degreeFilter.value = '';
        displayUniversities(allUniversities);
    });

    
    const courseModal = document.getElementById('courseModal');
    if (courseModal) {
        const closeBtn = courseModal.querySelector('.close-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeModal);
        }
        courseModal.addEventListener('click', (e) => {
            if (e.target.id === 'courseModal') closeModal();
        });
    }
}

function filterUniversities() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const countryFilter = document.getElementById('countryFilter').value;
    const degreeFilter = document.getElementById('degreeFilter');
    const degreeValue = degreeFilter ? degreeFilter.value : '';

    let filtered = allUniversities;

    
    if (searchTerm) {
        filtered = filtered.filter(uni => 
            uni.name.toLowerCase().includes(searchTerm) ||
            (uni.city && uni.city.toLowerCase().includes(searchTerm)) ||
            uni.country.toLowerCase().includes(searchTerm)
        );
    }

    
    if (countryFilter) {
        filtered = filtered.filter(uni => uni.country === countryFilter);
    }

    
    if (degreeValue) {
        const universitiesWithDegree = new Set();
        allCourses
            .filter(course => course.degree === degreeValue)
            .forEach(course => universitiesWithDegree.add(course.universityId));
        
        filtered = filtered.filter(uni => universitiesWithDegree.has(uni.id));
    }

    displayUniversities(filtered);
}

function displayUniversities(universities) {
    const grid = document.getElementById('universitiesGrid');
    const noResults = document.getElementById('noResults');

    if (universities.length === 0) {
        grid.innerHTML = '';
        if (noResults) noResults.classList.remove('hidden');
        return;
    }

    if (noResults) noResults.classList.add('hidden');

    grid.innerHTML = universities.map(uni => {
        const courses = allCourses.filter(c => c.universityId === uni.id);
        
        return `
            <div class="university-card">
                <div class="university-header">
                    <div class="university-logo">
                        ${uni.name.charAt(0)}
                    </div>
                    <h3>${uni.name}</h3>
                    <p class="university-location">📍 ${uni.city || ''}, ${uni.country}</p>
                </div>
                <div class="university-body">
                    ${uni.ranking && uni.ranking.world ? `
                        <div class="university-ranking">
                            <div class="ranking-item">
                                <strong>#${uni.ranking.world}</strong>
                                <span>World</span>
                            </div>
                            ${uni.ranking.national ? `
                                <div class="ranking-item">
                                    <strong>#${uni.ranking.national}</strong>
                                    <span>National</span>
                                </div>
                            ` : ''}
                        </div>
                    ` : ''}
                    
                    <p class="university-description">
                        ${uni.description || 'A prestigious institution offering world-class education.'}
                    </p>
                    
                    <div class="university-courses">
                        <strong>Available Courses:</strong>
                        <div class="courses-count">${courses.length} Programs</div>
                    </div>
                </div>
                <div class="university-footer">
                    <button class="btn btn-primary" onclick="viewCourses('${uni.id}')">
                        View Courses
                    </button>
                    ${uni.website ? `
                        <a href="${uni.website}" target="_blank" class="btn btn-secondary">
                            Website →
                        </a>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

window.viewCourses = function(universityId) {
    const university = allUniversities.find(u => u.id === universityId);
    const courses = allCourses.filter(c => c.universityId === universityId);

    const modal = document.getElementById('courseModal');
    const modalTitle = document.getElementById('modalUniversityName');
    const coursesList = document.getElementById('modalCoursesList');

    modalTitle.textContent = university.name;

    if (courses.length === 0) {
        coursesList.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--text-secondary);">No courses available at this time.</p>';
    } else {
        coursesList.innerHTML = courses.map(course => `
            <div class="course-item">
                <h4>${course.name}</h4>
                <div class="course-info">
                    <div class="info-item">
                        <strong>Degree:</strong> ${course.degree}
                    </div>
                    <div class="info-item">
                        <strong>Duration:</strong> ${course.duration.value} ${course.duration.unit}
                    </div>
                    <div class="info-item">
                        <strong>Tuition:</strong> ${course.currency} ${course.tuitionFee.toLocaleString()}
                    </div>
                    <div class="info-item">
                        <strong>Intakes:</strong> ${course.intakeMonths.join(', ')}
                    </div>
                </div>
                ${course.requirements ? `
                    <div class="course-requirements">
                        <h5>Requirements:</h5>
                        <ul>
                            ${course.requirements.minGPA ? `<li>Min GPA: ${course.requirements.minGPA}</li>` : ''}
                            ${course.requirements.languageTest && course.requirements.languageTest !== 'None' ? `
                                <li>${course.requirements.languageTest}: ${course.requirements.minLanguageScore || 'Required'}</li>
                            ` : ''}
                            ${course.requirements.workExperience ? `<li>Work Experience: ${course.requirements.workExperience}</li>` : ''}
                            ${course.requirements.otherRequirements ? `<li>${course.requirements.otherRequirements}</li>` : ''}
                        </ul>
                    </div>
                ` : ''}
                ${currentUser && currentUser.user.role === 'student' ? `
                    <div style="margin-top: 1rem; text-align: right;">
                        <button class="btn btn-primary" onclick="applyToCourse('${course.id}', '${universityId}')">
                            📝 Apply Now
                        </button>
                    </div>
                ` : currentUser ? '' : `
                    <div class="login-prompt">
                        <p>Want to apply to this course?</p>
                        <a href="login.html" class="btn btn-primary btn-small">Login to Apply</a>
                    </div>
                `}
            </div>
        `).join('');
    }

    modal.classList.remove('hidden');
};

window.applyToCourse = function(courseId, universityId) {
    if (!currentUser || currentUser.user.role !== 'student') {
        alert('Please login as a student to apply');
        window.location.href = 'login.html';
        return;
    }

    const course = allCourses.find(c => c.id === courseId);
    const university = allUniversities.find(u => u.id === universityId);

    if (!course || !university) {
        alert('Course or university not found');
        return;
    }

    
    const existingApps = DB.getAll('applications');
    const alreadyApplied = existingApps.some(app => 
        app.studentId === currentUser.profile.id && 
        app.courseId === courseId && 
        app.universityId === universityId
    );

    if (alreadyApplied) {
        alert('You have already applied to this course!\n\nCheck your dashboard to view the application status.');
        return;
    }

    
    const confirmMsg = `Apply to ${course.name} at ${university.name}?\n\n` +
                      `Degree: ${course.degree}\n` +
                      `Duration: ${course.duration.value} ${course.duration.unit}\n` +
                      `Tuition Fee: ${course.currency} ${course.tuitionFee.toLocaleString()}\n` +
                      `Application Fee: ${course.currency} ${course.applicationFee || 0}`;
    
    if (!confirm(confirmMsg)) {
        return;
    }

    try {
        
        const student = currentUser.profile;

        
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        let intakeMonth = course.intakeMonths[0] || 'September';
        let intakeYear = currentYear + 1;

        
        const applicationData = {
            applicationNumber: `APP${Date.now()}`,
            studentId: student.id,
            courseId: courseId,
            universityId: universityId,
            consultantId: student.assignedConsultant || null,
            status: 'Draft',
            intake: {
                month: intakeMonth,
                year: intakeYear
            },
            timeline: [
                {
                    status: 'Draft',
                    date: new Date().toISOString(),
                    note: 'Application created'
                }
            ],
            documents: [],
            comments: [],
            submittedAt: null
        };

        const newApplication = DB.create('applications', applicationData);

        console.log('✅ Application created:', newApplication);

        alert(`✅ Application Created Successfully!\n\n` +
              `Application Number: ${newApplication.applicationNumber}\n` +
              `University: ${university.name}\n` +
              `Course: ${course.name}\n\n` +
              `You can view and complete your application in the Student Dashboard.`);

        
        closeModal();

        
        setTimeout(() => {
            window.location.href = 'student/dashboard.html';
        }, 1000);

    } catch (error) {
        console.error('Error creating application:', error);
        alert('Failed to create application. Please try again.\n\nError: ' + error.message);
    }
};

function closeModal() {
    const modal = document.getElementById('courseModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}