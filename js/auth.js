
import { DB } from './storage.js';

export const Auth = {
    
    currentUser: null,

    
    login(email, password) {
        
        const normalizedEmail = email.toLowerCase().trim();
        
        const users = DB.getAll('users');
        const user = users.find(u => u.email.toLowerCase() === normalizedEmail && u.password === password);

        if (!user) {
            console.error('Login failed - Invalid credentials');
            throw new Error('Invalid email or password');
        }

        if (!user.isActive) {
            console.error('Login failed - Account inactive');
            throw new Error('Your account has been deactivated. Please contact support.');
        }

        console.log('✅ User authenticated:', user.email, 'User ID:', user.id, 'Role:', user.role);

        
        let profile = null;
        if (user.role === 'student') {
            
            const allStudents = DB.getAll('students');
            profile = allStudents.find(s => s.userId === user.id);
            
            console.log('🔍 Looking for student with userId:', user.id);
            console.log('📋 All students:', allStudents.map(s => ({ id: s.id, userId: s.userId, email: s.email })));
            
            if (!profile) {
                console.error('❌ Student profile not found for userId:', user.id);
                console.log('Creating new profile for existing user...');
                
                
                profile = DB.create('students', {
                    userId: user.id,
                    firstName: user.email.split('@')[0],
                    lastName: 'User',
                    email: user.email,
                    phone: '',
                    country: '',
                    dateOfBirth: null,
                    address: {
                        street: '',
                        city: '',
                        state: '',
                        zipCode: '',
                        country: ''
                    },
                    assignedConsultant: null,
                    documents: [],
                    education: [],
                    languageTests: [],
                    notes: '',
                    status: 'active'
                });
                
                console.log('✅ Created new student profile:', profile);
            } else {
                console.log('✅ Student profile found:', profile.firstName, profile.lastName, 'Profile ID:', profile.id, 'userId:', profile.userId);
            }
            
            
            if (profile.userId !== user.id) {
                console.error('❌ CRITICAL: Profile userId mismatch!', 'Expected:', user.id, 'Got:', profile.userId);
                throw new Error('Profile data mismatch. Please contact support.');
            }
            
        } else if (user.role === 'consultant') {
            const allConsultants = DB.getAll('consultants');
            profile = allConsultants.find(c => c.userId === user.id);
            
            if (!profile) {
                console.error('❌ Consultant profile not found for userId:', user.id);
                throw new Error('Consultant profile not found. Please contact support.');
            }
            
            console.log('✅ Consultant profile loaded:', profile.firstName, profile.lastName);
        } else if (user.role === 'admin') {
            console.log('✅ Admin user logged in');
        }

        
        const session = {
            user: {
                id: user.id,
                email: user.email,
                role: user.role
            },
            profile: profile,
            loginTime: new Date().toISOString()
        };

        sessionStorage.setItem('currentUser', JSON.stringify(session));
        this.currentUser = session;

        
        DB.update('users', user.id, { lastLogin: new Date().toISOString() });

        console.log('✅ Session created successfully');
        console.log('📦 Session data:', session);
        
        return session;
    },

    
    register(userData) {
        const { email, password, firstName, lastName, phone, country, inquiry } = userData;

        
        const normalizedEmail = email.toLowerCase().trim();

        
        const existingUser = DB.getAll('users').find(u => u.email.toLowerCase() === normalizedEmail);
        if (existingUser) {
            console.error('Registration failed - Email already exists:', normalizedEmail);
            throw new Error('An account with this email already exists. Please login instead.');
        }

        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(normalizedEmail)) {
            throw new Error('Invalid email format');
        }

        
        if (password.length < 6) {
            throw new Error('Password must be at least 6 characters');
        }

        try {
            console.log('📝 Creating new user account for:', normalizedEmail);
            
            
            const user = DB.create('users', {
                email: normalizedEmail,
                password: password,
                role: 'student',
                isActive: true,
                isEmailVerified: false,
                lastLogin: null
            });

            console.log('✅ User account created with ID:', user.id);

            
            const student = DB.create('students', {
                userId: user.id,  
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: normalizedEmail,  
                phone: phone.trim() || '',
                country: country || '',
                dateOfBirth: null,
                address: {
                    street: '',
                    city: '',
                    state: '',
                    zipCode: '',
                    country: country || ''
                },
                assignedConsultant: null,
                documents: [],
                education: [],
                languageTests: [],
                notes: '',
                status: 'active'
            });

            console.log('✅ Student profile created with ID:', student.id, 'linked to userId:', student.userId);

            
            const allStudents = DB.getAll('students');
            const verifyStudent = allStudents.find(s => s.userId === user.id);
            
            if (!verifyStudent) {
                console.error('❌ CRITICAL: Failed to find newly created student profile!');
                console.log('User ID:', user.id);
                console.log('All students:', allStudents);
                throw new Error('Failed to create student profile');
            }

            if (verifyStudent.id !== student.id) {
                console.error('❌ CRITICAL: Student ID mismatch!');
                throw new Error('Profile creation error');
            }

            console.log('✅ VERIFIED: Student profile correctly linked');
            console.log('   User ID:', user.id);
            console.log('   Student userId:', verifyStudent.userId);
            console.log('   Match:', user.id === verifyStudent.userId);

            
            if (inquiry && inquiry.trim()) {
                try {
                    const newInquiry = DB.create('inquiries', {
                        studentId: student.id,
                        consultantId: null,
                        inquiryNumber: `INQ${Date.now()}`,
                        subject: 'Initial Inquiry',
                        message: inquiry.trim(),
                        category: 'General',
                        priority: 'Medium',
                        status: 'Pending',
                        responses: []
                    });
                    console.log('✅ Initial inquiry created:', newInquiry.inquiryNumber);
                } catch (error) {
                    console.error('Error creating inquiry:', error);
                }
            }

            console.log('✅ Registration completed successfully');
            
            return { 
                success: true,
                user: user, 
                student: student 
            };

        } catch (error) {
            console.error('❌ Registration error:', error);
            throw new Error('Registration failed: ' + error.message);
        }
    },

    
    logout() {
        console.log('🚪 Logging out...');
        sessionStorage.removeItem('currentUser');
        this.currentUser = null;
        
        
        const currentPath = window.location.pathname;
        if (currentPath.includes('/student/') || currentPath.includes('/consultant/') || currentPath.includes('/admin/')) {
            window.location.href = '../login.html';
        } else {
            window.location.href = 'login.html';
        }
    },

    
    getCurrentUser() {
        if (this.currentUser) {
            return this.currentUser;
        }

        const sessionData = sessionStorage.getItem('currentUser');
        if (sessionData) {
            try {
                this.currentUser = JSON.parse(sessionData);
                console.log('✅ Session loaded for:', this.currentUser.user.email);
                return this.currentUser;
            } catch (error) {
                console.error('❌ Error parsing session data:', error);
                sessionStorage.removeItem('currentUser');
                return null;
            }
        }

        return null;
    },

    
    isAuthenticated() {
        return this.getCurrentUser() !== null;
    },

    
    hasRole(role) {
        const user = this.getCurrentUser();
        return user && user.user.role === role;
    },

    
    requireAuth() {
        if (!this.isAuthenticated()) {
            const currentPath = window.location.pathname;
            if (currentPath.includes('/student/') || currentPath.includes('/consultant/') || currentPath.includes('/admin/')) {
                window.location.href = '../login.html';
            } else {
                window.location.href = 'login.html';
            }
            return false;
        }
        return true;
    },

    
    requireRole(role) {
        if (!this.isAuthenticated()) {
            const currentPath = window.location.pathname;
            if (currentPath.includes('/student/') || currentPath.includes('/consultant/') || currentPath.includes('/admin/')) {
                window.location.href = '../login.html';
            } else {
                window.location.href = 'login.html';
            }
            return false;
        }

        if (!this.hasRole(role)) {
            alert('Access denied. You do not have permission to view this page.');
            this.logout();
            return false;
        }

        return true;
    },

    
    changePassword(oldPassword, newPassword) {
        const currentUser = this.getCurrentUser();
        if (!currentUser) {
            throw new Error('Not authenticated');
        }

        const user = DB.getById('users', currentUser.user.id);
        
        if (user.password !== oldPassword) {
            throw new Error('Current password is incorrect');
        }

        if (newPassword.length < 6) {
            throw new Error('New password must be at least 6 characters');
        }

        DB.update('users', user.id, { password: newPassword });
        return true;
    }
};