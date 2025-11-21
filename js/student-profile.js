
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { Utils } from './common.js';

let currentStudent = null;

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('student')) {
        return;
    }

    loadProfile();
    setupEventListeners();
    console.log('✅ Student Profile Page Loaded');
});

function loadProfile() {
    try {
        const user = Auth.getCurrentUser();
        currentStudent = DB.findOne('students', { userId: user.user.id });

        if (!currentStudent) {
            Utils.showMessage('message', 'Student profile not found', 'error');
            return;
        }

        
        document.getElementById('profileAvatar').textContent = 
            currentStudent.firstName.charAt(0).toUpperCase();
        document.getElementById('profileName').textContent = 
            `${currentStudent.firstName} ${currentStudent.lastName}`;
        document.getElementById('profileEmail').textContent = currentStudent.email;

        
        loadPersonalInfo();
        loadContactInfo();
        loadEducation();
        loadLanguageTests();
        loadDocuments();

    } catch (error) {
        console.error('Error loading profile:', error);
        Utils.showMessage('message', 'Error loading profile', 'error');
    }
}

function loadPersonalInfo() {
    const container = document.getElementById('personalInfo');
    
    container.innerHTML = `
        <div class="info-row">
            <span class="info-label">First Name:</span>
            <span class="info-value">${currentStudent.firstName}</span>
        </div>
        <div class="info-row">
            <span class="info-label">Last Name:</span>
            <span class="info-value">${currentStudent.lastName}</span>
        </div>
        <div class="info-row">
            <span class="info-label">Date of Birth:</span>
            <span class="info-value">${currentStudent.dateOfBirth ? Utils.formatDate(currentStudent.dateOfBirth) : 'Not set'}</span>
        </div>
        <div class="info-row">
            <span class="info-label">Country:</span>
            <span class="info-value">${currentStudent.country || 'Not set'}</span>
        </div>
    `;
}

function loadContactInfo() {
    const container = document.getElementById('contactInfo');
    
    container.innerHTML = `
        <div class="info-row">
            <span class="info-label">Email:</span>
            <span class="info-value">${currentStudent.email}</span>
        </div>
        <div class="info-row">
            <span class="info-label">Phone:</span>
            <span class="info-value">${currentStudent.phone || 'Not set'}</span>
        </div>
        <div class="info-row">
            <span class="info-label">City:</span>
            <span class="info-value">${currentStudent.address?.city || 'Not set'}</span>
        </div>
        <div class="info-row">
            <span class="info-label">Address:</span>
            <span class="info-value">${currentStudent.address?.street || 'Not set'}</span>
        </div>
    `;
}

function loadEducation() {
    const container = document.getElementById('educationList');
    
    if (!currentStudent.education || currentStudent.education.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                <p>No education records added yet</p>
            </div>
        `;
        return;
    }

    container.innerHTML = currentStudent.education.map(edu => `
        <div class="education-item">
            <h4>${edu.institution}</h4>
            <div class="education-details">
                <p><strong>Degree:</strong> ${edu.degree}</p>
                <p><strong>Field:</strong> ${edu.fieldOfStudy}</p>
                <p><strong>Period:</strong> ${Utils.formatDate(edu.startDate)} - ${Utils.formatDate(edu.endDate)}</p>
                ${edu.gpa ? `<p><strong>GPA:</strong> ${edu.gpa}</p>` : ''}
            </div>
        </div>
    `).join('');
}

function loadLanguageTests() {
    const container = document.getElementById('languageTestsList');
    
    if (!currentStudent.languageTests || currentStudent.languageTests.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                <p>No language test scores added yet</p>
            </div>
        `;
        return;
    }

    container.innerHTML = currentStudent.languageTests.map(test => `
        <div class="test-item">
            <div>
                <div class="test-name">${test.testName}</div>
                <div class="test-date">${Utils.formatDate(test.date)}</div>
            </div>
            <div class="test-score">${test.score}</div>
        </div>
    `).join('');
}

function loadDocuments() {
    const container = document.getElementById('documentsList');
    
    if (!currentStudent.documents || currentStudent.documents.length === 0) {
        container.innerHTML = `
            <div class="no-documents">
                <p>No documents uploaded yet</p>
            </div>
        `;
        return;
    }

    container.innerHTML = currentStudent.documents.map((doc, index) => `
        <div class="document-item">
            <div class="document-info">
                <div class="document-icon">📄</div>
                <div class="document-details">
                    <h4>${doc.name}</h4>
                    <p>${doc.type} • Uploaded ${Utils.formatDate(doc.uploadedAt)}</p>
                </div>
            </div>
            <div class="document-actions">
                <button class="btn btn-primary btn-small" onclick="viewDocument(${index})">View</button>
                <button class="btn btn-danger btn-small" onclick="deleteDocument(${index})">Delete</button>
            </div>
        </div>
    `).join('');
}

function setupEventListeners() {
    
    document.getElementById('editPersonalBtn').addEventListener('click', openEditPersonalModal);

    
    document.getElementById('editContactBtn').addEventListener('click', openEditContactModal);

    
    document.getElementById('addEducationBtn').addEventListener('click', openAddEducationModal);

    
    document.getElementById('addLanguageTestBtn').addEventListener('click', openAddLanguageTestModal);

    
    document.getElementById('uploadForm').addEventListener('submit', handleDocumentUpload);
    document.getElementById('documentFile').addEventListener('change', handleFileSelect);

    
    setupModalClosers();

    
    document.getElementById('editPersonalForm').addEventListener('submit', handlePersonalInfoUpdate);
    document.getElementById('editContactForm').addEventListener('submit', handleContactInfoUpdate);
    document.getElementById('addEducationForm').addEventListener('submit', handleAddEducation);
    document.getElementById('addLanguageTestForm').addEventListener('submit', handleAddLanguageTest);

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function openEditPersonalModal() {
    document.getElementById('editFirstName').value = currentStudent.firstName;
    document.getElementById('editLastName').value = currentStudent.lastName;
    document.getElementById('editDateOfBirth').value = currentStudent.dateOfBirth || '';
    document.getElementById('editCountry').value = currentStudent.country || '';
    document.getElementById('editPersonalModal').classList.remove('hidden');
}

function openEditContactModal() {
    document.getElementById('editPhone').value = currentStudent.phone || '';
    document.getElementById('editStreet').value = currentStudent.address?.street || '';
    document.getElementById('editCity').value = currentStudent.address?.city || '';
    document.getElementById('editState').value = currentStudent.address?.state || '';
    document.getElementById('editZipCode').value = currentStudent.address?.zipCode || '';
    document.getElementById('editAddressCountry').value = currentStudent.address?.country || '';
    document.getElementById('editContactModal').classList.remove('hidden');
}

function openAddEducationModal() {
    document.getElementById('addEducationForm').reset();
    document.getElementById('addEducationModal').classList.remove('hidden');
}

function openAddLanguageTestModal() {
    document.getElementById('addLanguageTestForm').reset();
    document.getElementById('addLanguageTestModal').classList.remove('hidden');
}

function setupModalClosers() {
    document.getElementById('closePersonalModal').addEventListener('click', () => {
        document.getElementById('editPersonalModal').classList.add('hidden');
    });

    document.getElementById('closeContactModal').addEventListener('click', () => {
        document.getElementById('editContactModal').classList.add('hidden');
    });

    document.getElementById('closeEducationModal').addEventListener('click', () => {
        document.getElementById('addEducationModal').classList.add('hidden');
    });

    document.getElementById('closeLanguageTestModal').addEventListener('click', () => {
        document.getElementById('addLanguageTestModal').classList.add('hidden');
    });
}

function handlePersonalInfoUpdate(e) {
    e.preventDefault();

    const updates = {
        firstName: document.getElementById('editFirstName').value.trim(),
        lastName: document.getElementById('editLastName').value.trim(),
        dateOfBirth: document.getElementById('editDateOfBirth').value,
        country: document.getElementById('editCountry').value
    };

    try {
        DB.update('students', currentStudent.id, updates);
        Utils.showMessage('message', 'Personal information updated successfully', 'success');
        document.getElementById('editPersonalModal').classList.add('hidden');
        loadProfile();
    } catch (error) {
        console.error('Error updating personal info:', error);
        Utils.showMessage('message', 'Error updating personal information', 'error');
    }
}

function handleContactInfoUpdate(e) {
    e.preventDefault();

    const updates = {
        phone: document.getElementById('editPhone').value.trim(),
        address: {
            street: document.getElementById('editStreet').value.trim(),
            city: document.getElementById('editCity').value.trim(),
            state: document.getElementById('editState').value.trim(),
            zipCode: document.getElementById('editZipCode').value.trim(),
            country: document.getElementById('editAddressCountry').value.trim()
        }
    };

    try {
        DB.update('students', currentStudent.id, updates);
        Utils.showMessage('message', 'Contact information updated successfully', 'success');
        document.getElementById('editContactModal').classList.add('hidden');
        loadProfile();
    } catch (error) {
        console.error('Error updating contact info:', error);
        Utils.showMessage('message', 'Error updating contact information', 'error');
    }
}

function handleAddEducation(e) {
    e.preventDefault();

    const newEducation = {
        institution: document.getElementById('institution').value.trim(),
        degree: document.getElementById('degree').value.trim(),
        fieldOfStudy: document.getElementById('fieldOfStudy').value.trim(),
        startDate: document.getElementById('startDate').value,
        endDate: document.getElementById('endDate').value,
        gpa: parseFloat(document.getElementById('gpa').value) || null
    };

    try {
        if (!currentStudent.education) {
            currentStudent.education = [];
        }
        currentStudent.education.push(newEducation);
        DB.update('students', currentStudent.id, { education: currentStudent.education });
        
        Utils.showMessage('message', 'Education added successfully', 'success');
        document.getElementById('addEducationModal').classList.add('hidden');
        loadProfile();
    } catch (error) {
        console.error('Error adding education:', error);
        Utils.showMessage('message', 'Error adding education', 'error');
    }
}

function handleAddLanguageTest(e) {
    e.preventDefault();

    const newTest = {
        testName: document.getElementById('testName').value,
        score: parseFloat(document.getElementById('testScore').value),
        date: document.getElementById('testDate').value
    };

    try {
        if (!currentStudent.languageTests) {
            currentStudent.languageTests = [];
        }
        currentStudent.languageTests.push(newTest);
        DB.update('students', currentStudent.id, { languageTests: currentStudent.languageTests });
        
        Utils.showMessage('message', 'Language test score added successfully', 'success');
        document.getElementById('addLanguageTestModal').classList.add('hidden');
        loadProfile();
    } catch (error) {
        console.error('Error adding language test:', error);
        Utils.showMessage('message', 'Error adding language test', 'error');
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    const fileNameEl = document.getElementById('fileName');
    
    if (file) {
        fileNameEl.textContent = `Selected: ${file.name}`;
    } else {
        fileNameEl.textContent = '';
    }
}

function handleDocumentUpload(e) {
    e.preventDefault();

    const name = document.getElementById('documentName').value.trim();
    const type = document.getElementById('documentType').value;
    const file = document.getElementById('documentFile').files[0];

    if (!file) {
        Utils.showMessage('message', 'Please select a file', 'error');
        return;
    }

    
    const newDocument = {
        name: name,
        type: type,
        url: `#${file.name}`,
        uploadedAt: new Date().toISOString()
    };

    try {
        if (!currentStudent.documents) {
            currentStudent.documents = [];
        }
        currentStudent.documents.push(newDocument);
        DB.update('students', currentStudent.id, { documents: currentStudent.documents });
        
        Utils.showMessage('message', 'Document uploaded successfully', 'success');
        document.getElementById('uploadForm').reset();
        document.getElementById('fileName').textContent = '';
        loadProfile();
    } catch (error) {
        console.error('Error uploading document:', error);
        Utils.showMessage('message', 'Error uploading document', 'error');
    }
}

window.viewDocument = function(index) {
    const doc = currentStudent.documents[index];
    alert(`Document: ${doc.name}\nType: ${doc.type}\n\nIn a real application, this would open/download the document.`);
};

window.deleteDocument = function(index) {
    if (!confirm('Are you sure you want to delete this document?')) {
        return;
    }

    try {
        currentStudent.documents.splice(index, 1);
        DB.update('students', currentStudent.id, { documents: currentStudent.documents });
        Utils.showMessage('message', 'Document deleted successfully', 'success');
        loadProfile();
    } catch (error) {
        console.error('Error deleting document:', error);
        Utils.showMessage('message', 'Error deleting document', 'error');
    }
};