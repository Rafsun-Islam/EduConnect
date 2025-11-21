// storage.js - LocalStorage Database Management 

export const DB = {
    // Initialize database with default data
    init() {
        const initialized = localStorage.getItem('educonnect_initialized');
        
        if (!initialized) {
            console.log('🔄 First time initialization - Creating seed data...');
            this.seedDatabase();
            localStorage.setItem('educonnect_initialized', 'true');
            localStorage.setItem('educonnect_init_date', new Date().toISOString());
        } else {
            console.log('✅ Database already initialized');
            console.log('📅 Initialized on:', localStorage.getItem('educonnect_init_date'));
        }
        
        // Always verify data integrity on init
        this.verifyIntegrity();
    },

    // RESET DATABASE 
    reset() {
        console.log('🔄 RESETTING DATABASE...');
        localStorage.clear();
        this.init();
        console.log('✅ Database reset complete');
    },

    // Seed database with initial data
    seedDatabase() {
        console.log('🌱 Seeding database with initial data...');
        
        // Default Users
        const users = [
            {
                id: 'u1',
                email: 'student@educonnect.com',
                password: 'student123',
                role: 'student',
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'u2',
                email: 'consultant@educonnect.com',
                password: 'consultant123',
                role: 'consultant',
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'u3',
                email: 'admin@educonnect.com',
                password: 'admin123',
                role: 'admin',
                isActive: true,
                createdAt: new Date().toISOString()
            }
        ];

        // Default Students
        const students = [
            {
                id: 's1',
                userId: 'u1',
                firstName: 'John',
                lastName: 'Doe',
                email: 'student@educonnect.com',
                phone: '+1234567890',
                country: 'Bangladesh',
                dateOfBirth: '2000-01-15',
                address: {
                    street: '123 Main St',
                    city: 'Dhaka',
                    country: 'Bangladesh'
                },
                assignedConsultant: 'c1',
                documents: [],
                education: [
                    {
                        institution: 'ABC University',
                        degree: 'Bachelor',
                        fieldOfStudy: 'Computer Science',
                        gpa: 3.8,
                        startDate: '2018-01-01',
                        endDate: '2022-06-01'
                    }
                ],
                languageTests: [
                    {
                        testName: 'IELTS',
                        score: 7.5,
                        date: '2023-05-15'
                    }
                ],
                status: 'active',
                createdAt: new Date().toISOString()
            }
        ];

        // Default Consultants
        const consultants = [
            {
                id: 'c1',
                userId: 'u2',
                firstName: 'Jane',
                lastName: 'Wilson',
                email: 'consultant@educonnect.com',
                phone: '+1234567899',
                specialization: ['USA', 'UK', 'Canada'],
                experience: 5,
                assignedStudents: ['s1'],
                performance: {
                    totalStudents: 1,
                    activeStudents: 1,
                    successfulApplications: 15,
                    averageResponseTime: 2
                },
                availability: 'available',
                createdAt: new Date().toISOString()
            }
        ];

        // Default Universities
        const universities = [
            {
                id: 'uni1',
                name: 'Harvard University',
                country: 'USA',
                city: 'Cambridge',
                ranking: { world: 1, national: 1 },
                website: 'https://www.harvard.edu',
                logo: 'https://via.placeholder.com/100?text=Harvard',
                description: 'Harvard University is a private Ivy League research university in Cambridge, Massachusetts.',
                contactInfo: {
                    email: 'admissions@harvard.edu',
                    phone: '+1-617-495-1000',
                    address: 'Massachusetts Hall, Cambridge, MA 02138'
                },
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'uni2',
                name: 'Stanford University',
                country: 'USA',
                city: 'Stanford',
                ranking: { world: 2, national: 2 },
                website: 'https://www.stanford.edu',
                logo: 'https://via.placeholder.com/100?text=Stanford',
                description: 'Stanford University is a private research university in Stanford, California.',
                contactInfo: {
                    email: 'admission@stanford.edu',
                    phone: '+1-650-723-2300',
                    address: 'Stanford, CA 94305'
                },
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'uni3',
                name: 'University of Oxford',
                country: 'UK',
                city: 'Oxford',
                ranking: { world: 3, national: 1 },
                website: 'https://www.ox.ac.uk',
                logo: 'https://via.placeholder.com/100?text=Oxford',
                description: 'The University of Oxford is a collegiate research university in Oxford, England.',
                contactInfo: {
                    email: 'admissions@ox.ac.uk',
                    phone: '+44-1865-270000',
                    address: 'Wellington Square, Oxford OX1 2JD'
                },
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'uni4',
                name: 'University of Cambridge',
                country: 'UK',
                city: 'Cambridge',
                ranking: { world: 4, national: 2 },
                website: 'https://www.cam.ac.uk',
                logo: 'https://via.placeholder.com/100?text=Cambridge',
                description: 'The University of Cambridge is a collegiate research university in Cambridge, United Kingdom.',
                contactInfo: {
                    email: 'admissions@cam.ac.uk',
                    phone: '+44-1223-337733',
                    address: 'The Old Schools, Trinity Lane, Cambridge CB2 1TN'
                },
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'uni5',
                name: 'University of Toronto',
                country: 'Canada',
                city: 'Toronto',
                ranking: { world: 18, national: 1 },
                website: 'https://www.utoronto.ca',
                logo: 'https://via.placeholder.com/100?text=UofT',
                description: 'The University of Toronto is a public research university in Toronto, Ontario, Canada.',
                contactInfo: {
                    email: 'admissions@utoronto.ca',
                    phone: '+1-416-978-2011',
                    address: '27 King\'s College Circle, Toronto, ON M5S 1A1'
                },
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'uni6',
                name: 'Australian National University',
                country: 'Australia',
                city: 'Canberra',
                ranking: { world: 27, national: 1 },
                website: 'https://www.anu.edu.au',
                logo: 'https://via.placeholder.com/100?text=ANU',
                description: 'The Australian National University is a public research university located in Canberra.',
                contactInfo: {
                    email: 'admissions@anu.edu.au',
                    phone: '+61-2-6125-5111',
                    address: 'Acton ACT 2601, Australia'
                },
                isActive: true,
                createdAt: new Date().toISOString()
            }
        ];

        // Default Courses
        const courses = [
            {
                id: 'c1',
                universityId: 'uni1',
                name: 'Computer Science',
                degree: 'Master',
                duration: { value: 24, unit: 'months' },
                tuitionFee: 55000,
                currency: 'USD',
                intakeMonths: ['September', 'January'],
                requirements: {
                    minGPA: 3.5,
                    languageTest: 'IELTS',
                    minLanguageScore: 7.0,
                    workExperience: 'Not required',
                    otherRequirements: 'GRE required'
                },
                applicationFee: 100,
                scholarships: [
                    { name: 'Merit Scholarship', amount: 10000, criteria: 'GPA > 3.8' }
                ],
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'c2',
                universityId: 'uni1',
                name: 'Business Administration (MBA)',
                degree: 'Master',
                duration: { value: 24, unit: 'months' },
                tuitionFee: 73000,
                currency: 'USD',
                intakeMonths: ['September'],
                requirements: {
                    minGPA: 3.3,
                    languageTest: 'TOEFL',
                    minLanguageScore: 100,
                    workExperience: '2-5 years required',
                    otherRequirements: 'GMAT required'
                },
                applicationFee: 250,
                scholarships: [],
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'c3',
                universityId: 'uni2',
                name: 'Artificial Intelligence',
                degree: 'Master',
                duration: { value: 24, unit: 'months' },
                tuitionFee: 54000,
                currency: 'USD',
                intakeMonths: ['September'],
                requirements: {
                    minGPA: 3.6,
                    languageTest: 'IELTS',
                    minLanguageScore: 7.5,
                    workExperience: 'Not required',
                    otherRequirements: 'Strong programming background'
                },
                applicationFee: 125,
                scholarships: [
                    { name: 'Tech Scholarship', amount: 15000, criteria: 'Outstanding academic record' }
                ],
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'c4',
                universityId: 'uni3',
                name: 'Law (LLM)',
                degree: 'Master',
                duration: { value: 12, unit: 'months' },
                tuitionFee: 35000,
                currency: 'GBP',
                intakeMonths: ['October'],
                requirements: {
                    minGPA: 3.5,
                    languageTest: 'IELTS',
                    minLanguageScore: 7.5,
                    workExperience: 'Not required',
                    otherRequirements: 'Law degree required'
                },
                applicationFee: 75,
                scholarships: [],
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'c5',
                universityId: 'uni4',
                name: 'Engineering',
                degree: 'Master',
                duration: { value: 12, unit: 'months' },
                tuitionFee: 32000,
                currency: 'GBP',
                intakeMonths: ['October'],
                requirements: {
                    minGPA: 3.4,
                    languageTest: 'IELTS',
                    minLanguageScore: 6.5,
                    workExperience: 'Not required',
                    otherRequirements: 'Engineering background required'
                },
                applicationFee: 80,
                scholarships: [
                    { name: 'Engineering Excellence', amount: 5000, criteria: 'Top performers' }
                ],
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 'c6',
                universityId: 'uni5',
                name: 'Data Science',
                degree: 'Master',
                duration: { value: 16, unit: 'months' },
                tuitionFee: 45000,
                currency: 'CAD',
                intakeMonths: ['September', 'January'],
                requirements: {
                    minGPA: 3.3,
                    languageTest: 'IELTS',
                    minLanguageScore: 6.5,
                    workExperience: 'Not required',
                    otherRequirements: 'Math/Stats background'
                },
                applicationFee: 110,
                scholarships: [],
                isActive: true,
                createdAt: new Date().toISOString()
            }
        ];

        // Default Applications
        const applications = [
            {
                id: 'app1',
                applicationNumber: 'APP20240001',
                studentId: 's1',
                courseId: 'c1',
                universityId: 'uni1',
                consultantId: 'c1',
                status: 'Processing',
                intake: { month: 'September', year: 2024 },
                timeline: [
                    { status: 'Draft', date: '2024-01-10T10:00:00Z', note: 'Application started' },
                    { status: 'Submitted', date: '2024-01-15T14:30:00Z', note: 'Application submitted' },
                    { status: 'Processing', date: '2024-01-20T09:00:00Z', note: 'Under review by university' }
                ],
                documents: [
                    { name: 'Transcript', url: '#', uploadedAt: '2024-01-12T10:00:00Z' },
                    { name: 'Passport', url: '#', uploadedAt: '2024-01-12T10:05:00Z' }
                ],
                comments: [
                    { author: 'c1', text: 'Application looks good!', createdAt: '2024-01-16T10:00:00Z' }
                ],
                submittedAt: '2024-01-15T14:30:00Z',
                createdAt: '2024-01-10T10:00:00Z'
            }
        ];

        // Default Inquiries
        const inquiries = [
            {
                id: 'inq1',
                inquiryNumber: 'INQ20240001',
                studentId: 's1',
                consultantId: 'c1',
                subject: 'Visa Requirements for USA',
                message: 'I would like to know about the visa requirements for studying in USA.',
                category: 'Visa',
                priority: 'High',
                status: 'Resolved',
                responses: [
                    {
                        author: 'c1',
                        message: 'You will need an F-1 student visa. I can help you with the application process.',
                        createdAt: '2024-01-11T10:00:00Z'
                    }
                ],
                resolvedAt: '2024-01-12T10:00:00Z',
                createdAt: '2024-01-10T15:30:00Z'
            }
        ];

        // Save to localStorage
        localStorage.setItem('users', JSON.stringify(users));
        localStorage.setItem('students', JSON.stringify(students));
        localStorage.setItem('consultants', JSON.stringify(consultants));
        localStorage.setItem('universities', JSON.stringify(universities));
        localStorage.setItem('courses', JSON.stringify(courses));
        localStorage.setItem('applications', JSON.stringify(applications));
        localStorage.setItem('inquiries', JSON.stringify(inquiries));
        
        console.log('✅ Database seeded successfully');
    },

    // Generic CRUD operations
    getAll(collection) {
        const data = localStorage.getItem(collection);
        return data ? JSON.parse(data) : [];
    },

    getById(collection, id) {
        const items = this.getAll(collection);
        return items.find(item => item.id === id);
    },

    getByField(collection, field, value) {
        const items = this.getAll(collection);
        return items.filter(item => item[field] === value);
    },

    findOne(collection, query) {
        const items = this.getAll(collection);
        return items.find(item => {
            return Object.keys(query).every(key => item[key] === query[key]);
        });
    },

    findMany(collection, query) {
        const items = this.getAll(collection);
        return items.filter(item => {
            return Object.keys(query).every(key => item[key] === query[key]);
        });
    },

    create(collection, data) {
        const items = this.getAll(collection);
        const newItem = {
            ...data,
            id: data.id || this.generateId(collection),
            createdAt: data.createdAt || new Date().toISOString()
        };
        items.push(newItem);
        localStorage.setItem(collection, JSON.stringify(items));
        console.log(`✅ Created ${collection}:`, newItem.id);
        return newItem;
    },

    update(collection, id, data) {
        const items = this.getAll(collection);
        const index = items.findIndex(item => item.id === id);
        
        if (index === -1) {
            throw new Error(`Item with id ${id} not found in ${collection}`);
        }

        items[index] = {
            ...items[index],
            ...data,
            updatedAt: new Date().toISOString()
        };

        localStorage.setItem(collection, JSON.stringify(items));
        console.log(`✅ Updated ${collection}:`, id);
        return items[index];
    },

    delete(collection, id) {
        const items = this.getAll(collection);
        const filteredItems = items.filter(item => item.id !== id);
        
        if (items.length === filteredItems.length) {
            throw new Error(`Item with id ${id} not found in ${collection}`);
        }

        localStorage.setItem(collection, JSON.stringify(filteredItems));
        console.log(`✅ Deleted ${collection}:`, id);
        return true;
    },

    // Generate unique ID for collection
    generateId(collection) {
        const items = this.getAll(collection);
        
        // Get prefix based on collection
        let prefix = collection.charAt(0);
        if (collection === 'users') prefix = 'u';
        if (collection === 'students') prefix = 's';
        if (collection === 'consultants') prefix = 'c';
        if (collection === 'universities') prefix = 'uni';
        if (collection === 'courses') prefix = 'c';
        if (collection === 'applications') prefix = 'app';
        if (collection === 'inquiries') prefix = 'inq';
        
        // Find highest number
        let maxNum = 0;
        items.forEach(item => {
            const match = item.id.match(/\d+$/);
            if (match) {
                const num = parseInt(match[0]);
                if (num > maxNum) maxNum = num;
            }
        });
        
        const newId = `${prefix}${maxNum + 1}`;
        console.log(`🆔 Generated new ID for ${collection}:`, newId);
        return newId;
    },

    // Verify database integrity
    verifyIntegrity() {
        const users = this.getAll('users');
        const students = this.getAll('students');
        const consultants = this.getAll('consultants');
        
        console.log('=== DATABASE INTEGRITY CHECK ===');
        console.log('Users:', users.length);
        console.log('Students:', students.length);
        console.log('Consultants:', consultants.length);
        
        // Check for orphaned profiles
        let issues = 0;
        
        students.forEach(student => {
            const user = users.find(u => u.id === student.userId);
            if (!user) {
                console.warn('⚠️ Orphaned student:', student.email, 'userId:', student.userId);
                issues++;
            }
        });
        
        consultants.forEach(consultant => {
            const user = users.find(u => u.id === consultant.userId);
            if (!user) {
                console.warn('⚠️ Orphaned consultant:', consultant.email, 'userId:', consultant.userId);
                issues++;
            }
        });
        
        // Check for users without profiles
        users.forEach(user => {
            if (user.role === 'student') {
                const student = students.find(s => s.userId === user.id);
                if (!student) {
                    console.warn('⚠️ User without profile:', user.email, 'ID:', user.id);
                    issues++;
                }
            }
        });
        
        if (issues === 0) {
            console.log('✅ Database integrity OK');
        } else {
            console.warn(`⚠️ Found ${issues} integrity issues`);
        }
        console.log('===============================');
    },

    // Clear all data
    clearAll() {
        localStorage.clear();
        this.init();
    },

    // Export database (for backup)
    export() {
        const data = {
            users: this.getAll('users'),
            students: this.getAll('students'),
            consultants: this.getAll('consultants'),
            universities: this.getAll('universities'),
            courses: this.getAll('courses'),
            applications: this.getAll('applications'),
            inquiries: this.getAll('inquiries')
        };
        return JSON.stringify(data, null, 2);
    },

    // Import database (for restore)
    import(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            Object.keys(data).forEach(collection => {
                localStorage.setItem(collection, JSON.stringify(data[collection]));
            });
            console.log('✅ Database imported successfully');
            return true;
        } catch (error) {
            console.error('❌ Database import failed:', error);
            return false;
        }
    }
};

// Initialize database when module loads
DB.init();