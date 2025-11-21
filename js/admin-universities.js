
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let allUniversities = [];
let currentUniversityId = null;
let currentCourses = [];
let isEditMode = false;
let isCourseEditMode = false;
let currentCourseId = null;

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('admin')) {
        return;
    }

    await loadUniversities();
    setupEventListeners();
    displayUniversities(allUniversities);
    console.log('✅ Admin Universities Page Loaded');
});

async function loadUniversities() {
    try {
        allUniversities = await API.universities.getAll();
    } catch (error) {
        console.error('Error loading universities:', error);
        Utils.showMessage('message', 'Error loading universities', 'error');
    }
}

function setupEventListeners() {
    
    document.getElementById('addUniversityBtn').addEventListener('click', openAddUniversityModal);

    
    document.getElementById('universityForm').addEventListener('submit', handleUniversitySubmit);
    document.getElementById('courseForm').addEventListener('submit', handleCourseSubmit);

    
    document.getElementById('addCourseBtn')?.addEventListener('click', openAddCourseModal);

    
    setupModalClosers();

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function displayUniversities(universities) {
    const grid = document.getElementById('universitiesGrid');
    const emptyState = document.getElementById('emptyState');

    if (universities.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    grid.innerHTML = universities.map(uni => {
        const courses = DB.getByField('courses', 'universityId', uni.id);

        return `
            <div class="university-card">
                <div class="university-header">
                    <div class="university-logo">${uni.name.charAt(0)}</div>
                    <h3 class="university-name">${uni.name}</h3>
                    <p class="university-location">📍 ${uni.city || ''}, ${uni.country}</p>
                </div>
                <div class="university-body">
                    ${uni.ranking ? `
                        <div class="university-ranking">
                            ${uni.ranking.world ? `
                                <div class="ranking-item">
                                    <div class="ranking-value">#${uni.ranking.world}</div>
                                    <div class="ranking-label">World</div>
                                </div>
                            ` : ''}
                            ${uni.ranking.national ? `
                                <div class="ranking-item">
                                    <div class="ranking-value">#${uni.ranking.national}</div>
                                    <div class="ranking-label">National</div>
                                </div>
                            ` : ''}
                        </div>
                    ` : ''}
                    
                    <div class="university-info">
                        <div class="info-row">
                            <span class="info-label">Website:</span>
                            <span class="info-value">${uni.website ? `<a href="${uni.website}" target="_blank">Visit</a>` : 'N/A'}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Courses:</span>
                            <span class="info-value">${courses.length} programs</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Status:</span>
                            <span class="info-value">
                                <span class="badge ${uni.isActive ? 'badge-success' : 'badge-danger'}">
                                    ${uni.isActive ? 'Active' : 'Inactive'}
                                </span>
                            </span>
                        </div>
                    </div>

                    ${uni.description ? `
                        <p class="university-description">${uni.description}</p>
                    ` : ''}
                </div>
                <div class="university-footer">
                    <button class="btn btn-primary" onclick="manageCourses('${uni.id}')">
                        Courses
                    </button>
                    <button class="btn btn-secondary" onclick="editUniversity('${uni.id}')">
                        Edit
                    </button>
                    <button class="btn btn-danger" onclick="deleteUniversity('${uni.id}')">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function openAddUniversityModal() {
    isEditMode = false;
    currentUniversityId = null;
    
    document.getElementById('modalTitle').textContent = 'Add New University';
    document.getElementById('universityForm').reset();
    document.getElementById('isActive').checked = true;
    
    document.getElementById('universityModal').classList.remove('hidden');
}

window.editUniversity = function(universityId) {
    const university = allUniversities.find(u => u.id === universityId);
    if (!university) return;

    isEditMode = true;
    currentUniversityId = universityId;
    
    document.getElementById('modalTitle').textContent = 'Edit University';
    
    
    document.getElementById('universityName').value = university.name;
    document.getElementById('country').value = university.country;
    document.getElementById('city').value = university.city || '';
    document.getElementById('worldRanking').value = university.ranking?.world || '';
    document.getElementById('nationalRanking').value = university.ranking?.national || '';
    document.getElementById('website').value = university.website || '';
    document.getElementById('description').value = university.description || '';
    document.getElementById('contactEmail').value = university.contactInfo?.email || '';
    document.getElementById('contactPhone').value = university.contactInfo?.phone || '';
    document.getElementById('contactAddress').value = university.contactInfo?.address || '';
    document.getElementById('isActive').checked = university.isActive;
    
    document.getElementById('universityModal').classList.remove('hidden');
};

window.deleteUniversity = async function(universityId) {
    const university = allUniversities.find(u => u.id === universityId);
    if (!university) return;

    if (!confirm(`Are you sure you want to delete ${university.name}? This will also delete all associated courses.`)) {
        return;
    }

    try {
        await API.universities.delete(universityId);
        Utils.showMessage('message', 'University deleted successfully', 'success');
        
        await loadUniversities();
        displayUniversities(allUniversities);

    } catch (error) {
        console.error('Error deleting university:', error);
        Utils.showMessage('message', 'Error deleting university', 'error');
    }
};

window.manageCourses = async function(universityId) {
    currentUniversityId = universityId;
    const university = allUniversities.find(u => u.id === universityId);
    
    if (!university) return;

    document.getElementById('coursesModalTitle').textContent = `Courses - ${university.name}`;
    
    currentCourses = await API.courses.getAll({ universityId: universityId });
    displayCourses();
    
    document.getElementById('coursesModal').classList.remove('hidden');
};

function displayCourses() {
    const listEl = document.getElementById('coursesList');
    const emptyState = document.getElementById('emptyCoursesState');

    if (currentCourses.length === 0) {
        listEl.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    listEl.innerHTML = currentCourses.map(course => `
        <div class="course-item">
            <div class="course-header">
                <div>
                    <h4 class="course-title">${course.name}</h4>
                    <p class="course-degree">${course.degree} • ${course.duration.value} ${course.duration.unit}</p>
                </div>
                <div class="course-actions">
                    <button class="btn btn-primary btn-small" onclick="editCourse('${course.id}')">Edit</button>
                    <button class="btn btn-danger btn-small" onclick="deleteCourse('${course.id}')">Delete</button>
                </div>
            </div>
            <div class="course-info-grid">
                <div class="course-info-item">
                    <div class="course-info-label">Tuition Fee</div>
                    <div class="course-info-value">${course.currency} ${course.tuitionFee.toLocaleString()}</div>
                </div>
                <div class="course-info-item">
                    <div class="course-info-label">Application Fee</div>
                    <div class="course-info-value">${course.currency} ${course.applicationFee || 0}</div>
                </div>
                <div class="course-info-item">
                    <div class="course-info-label">Intakes</div>
                    <div class="course-info-value">${course.intakeMonths?.join(', ') || 'N/A'}</div>
                </div>
            </div>
        </div>
    `).join('');
}

function openAddCourseModal() {
    isCourseEditMode = false;
    currentCourseId = null;
    
    document.getElementById('courseModalTitle').textContent = 'Add New Course';
    document.getElementById('courseForm').reset();
    document.getElementById('courseActive').checked = true;
    
    
    document.querySelectorAll('.intake-option input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
    });
    
    document.getElementById('courseModal').classList.remove('hidden');
}

window.editCourse = function(courseId) {
    const course = currentCourses.find(c => c.id === courseId);
    if (!course) return;

    isCourseEditMode = true;
    currentCourseId = courseId;
    
    document.getElementById('courseModalTitle').textContent = 'Edit Course';
    
    
    document.getElementById('courseName').value = course.name;
    document.getElementById('degree').value = course.degree;
    document.getElementById('duration').value = course.duration.value;
    document.getElementById('tuitionFee').value = course.tuitionFee;
    document.getElementById('currency').value = course.currency;
    document.getElementById('applicationFee').value = course.applicationFee || 0;
    document.getElementById('minGPA').value = course.requirements?.minGPA || '';
    document.getElementById('languageTest').value = course.requirements?.languageTest || '';
    document.getElementById('minLanguageScore').value = course.requirements?.minLanguageScore || '';
    document.getElementById('workExperience').value = course.requirements?.workExperience || '';
    document.getElementById('otherRequirements').value = course.requirements?.otherRequirements || '';
    document.getElementById('courseActive').checked = course.isActive;
    
    
    document.querySelectorAll('.intake-option input[type="checkbox"]').forEach(cb => {
        cb.checked = course.intakeMonths?.includes(cb.value) || false;
    });
    
    document.getElementById('courseModal').classList.remove('hidden');
};

window.deleteCourse = async function(courseId) {
    if (!confirm('Are you sure you want to delete this course?')) {
        return;
    }

    try {
        await API.courses.delete(courseId);
        Utils.showMessage('message', 'Course deleted successfully', 'success');
        
        currentCourses = await API.courses.getAll({ universityId: currentUniversityId });
        displayCourses();

    } catch (error) {
        console.error('Error deleting course:', error);
        Utils.showMessage('message', 'Error deleting course', 'error');
    }
};

async function handleUniversitySubmit(e) {
    e.preventDefault();

    const formData = {
        name: document.getElementById('universityName').value.trim(),
        country: document.getElementById('country').value,
        city: document.getElementById('city').value.trim(),
        ranking: {
            world: parseInt(document.getElementById('worldRanking').value) || null,
            national: parseInt(document.getElementById('nationalRanking').value) || null
        },
        website: document.getElementById('website').value.trim(),
        description: document.getElementById('description').value.trim(),
        contactInfo: {
            email: document.getElementById('contactEmail').value.trim(),
            phone: document.getElementById('contactPhone').value.trim(),
            address: document.getElementById('contactAddress').value.trim()
        },
        isActive: document.getElementById('isActive').checked
    };

    try {
        if (isEditMode && currentUniversityId) {
            await API.universities.update(currentUniversityId, formData);
            Utils.showMessage('message', 'University updated successfully', 'success');
        } else {
            await API.universities.create(formData);
            Utils.showMessage('message', 'University created successfully', 'success');
        }

        document.getElementById('universityModal').classList.add('hidden');
        await loadUniversities();
        displayUniversities(allUniversities);

    } catch (error) {
        console.error('Error saving university:', error);
        Utils.showMessage('message', 'Error saving university', 'error');
    }
}

async function handleCourseSubmit(e) {
    e.preventDefault();

    
    const intakeMonths = Array.from(
        document.querySelectorAll('.intake-option input[type="checkbox"]:checked')
    ).map(cb => cb.value);

    const formData = {
        universityId: currentUniversityId,
        name: document.getElementById('courseName').value.trim(),
        degree: document.getElementById('degree').value,
        duration: {
            value: parseInt(document.getElementById('duration').value),
            unit: 'months'
        },
        tuitionFee: parseFloat(document.getElementById('tuitionFee').value),
        currency: document.getElementById('currency').value,
        applicationFee: parseFloat(document.getElementById('applicationFee').value) || 0,
        intakeMonths: intakeMonths,
        requirements: {
            minGPA: parseFloat(document.getElementById('minGPA').value) || null,
            languageTest: document.getElementById('languageTest').value,
            minLanguageScore: parseFloat(document.getElementById('minLanguageScore').value) || null,
            workExperience: document.getElementById('workExperience').value.trim(),
            otherRequirements: document.getElementById('otherRequirements').value.trim()
        },
        isActive: document.getElementById('courseActive').checked
    };

    try {
        if (isCourseEditMode && currentCourseId) {
            await API.courses.update(currentCourseId, formData);
            Utils.showMessage('message', 'Course updated successfully', 'success');
        } else {
            await API.courses.create(formData);
            Utils.showMessage('message', 'Course created successfully', 'success');
        }

        document.getElementById('courseModal').classList.add('hidden');
        currentCourses = await API.courses.getAll({ universityId: currentUniversityId });
        displayCourses();

    } catch (error) {
        console.error('Error saving course:', error);
        Utils.showMessage('message', 'Error saving course', 'error');
    }
}

function setupModalClosers() {
    document.getElementById('closeModal').addEventListener('click', () => {
        document.getElementById('universityModal').classList.add('hidden');
    });

    document.getElementById('closeCoursesModal').addEventListener('click', () => {
        document.getElementById('coursesModal').classList.add('hidden');
    });

    document.getElementById('closeCourseModal').addEventListener('click', () => {
        document.getElementById('courseModal').classList.add('hidden');
    });
}