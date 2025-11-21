
import { DB } from './storage.js';

export const API = {
    
    delay(ms = 500) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    
    applications: {
        async getAll(filters = {}) {
            await API.delay();
            let applications = DB.getAll('applications');

            
            if (filters.studentId) {
                applications = applications.filter(app => app.studentId === filters.studentId);
            }
            if (filters.consultantId) {
                applications = applications.filter(app => app.consultantId === filters.consultantId);
            }
            if (filters.status) {
                applications = applications.filter(app => app.status === filters.status);
            }
            if (filters.universityId) {
                applications = applications.filter(app => app.universityId === filters.universityId);
            }

            
            return applications.map(app => this.populateApplication(app));
        },

        async getById(id) {
            await API.delay();
            const application = DB.getById('applications', id);
            return application ? this.populateApplication(application) : null;
        },

        async create(data) {
            await API.delay();
            const application = DB.create('applications', data);
            
            
            if (!application.timeline || application.timeline.length === 0) {
                application.timeline = [{
                    status: application.status,
                    date: new Date().toISOString(),
                    note: 'Application created'
                }];
                DB.update('applications', application.id, application);
            }

            return this.populateApplication(application);
        },

        async update(id, data) {
            await API.delay();
            const application = DB.update('applications', id, data);
            return this.populateApplication(application);
        },

        async updateStatus(id, status, note = '') {
            await API.delay();
            const application = DB.getById('applications', id);
            
            
            if (!application.timeline) {
                application.timeline = [];
            }
            application.timeline.push({
                status: status,
                date: new Date().toISOString(),
                note: note
            });

            
            application.status = status;

            
            if (status === 'Accepted' || status === 'Rejected') {
                application.decidedAt = new Date().toISOString();
            }

            const updated = DB.update('applications', id, application);
            return this.populateApplication(updated);
        },

        populateApplication(application) {
            const student = DB.getById('students', application.studentId);
            const course = DB.getById('courses', application.courseId);
            const university = DB.getById('universities', application.universityId);
            const consultant = application.consultantId ? DB.getById('consultants', application.consultantId) : null;

            return {
                ...application,
                student,
                course,
                university,
                consultant
            };
        }
    },

    
    inquiries: {
        async getAll(filters = {}) {
            await API.delay();
            let inquiries = DB.getAll('inquiries');

            
            if (filters.studentId) {
                inquiries = inquiries.filter(inq => inq.studentId === filters.studentId);
            }
            if (filters.consultantId) {
                inquiries = inquiries.filter(inq => inq.consultantId === filters.consultantId);
            }
            if (filters.status) {
                inquiries = inquiries.filter(inq => inq.status === filters.status);
            }

            
            return inquiries.map(inq => this.populateInquiry(inq));
        },

        async getById(id) {
            await API.delay();
            const inquiry = DB.getById('inquiries', id);
            return inquiry ? this.populateInquiry(inquiry) : null;
        },

        async create(data) {
            await API.delay();
            const inquiry = DB.create('inquiries', data);
            return this.populateInquiry(inquiry);
        },

        async addResponse(id, authorId, message) {
            await API.delay();
            const inquiry = DB.getById('inquiries', id);
            
            if (!inquiry.responses) {
                inquiry.responses = [];
            }

            inquiry.responses.push({
                author: authorId,
                message: message,
                createdAt: new Date().toISOString()
            });

            const updated = DB.update('inquiries', id, inquiry);
            return this.populateInquiry(updated);
        },

        async updateStatus(id, status) {
            await API.delay();
            const inquiry = DB.getById('inquiries', id);
            inquiry.status = status;
            
            if (status === 'Resolved') {
                inquiry.resolvedAt = new Date().toISOString();
            }

            const updated = DB.update('inquiries', id, inquiry);
            return this.populateInquiry(updated);
        },

        populateInquiry(inquiry) {
            const student = DB.getById('students', inquiry.studentId);
            const consultant = inquiry.consultantId ? DB.getById('consultants', inquiry.consultantId) : null;

            return {
                ...inquiry,
                student,
                consultant
            };
        }
    },

    
    students: {
        async getAll(filters = {}) {
            await API.delay();
            let students = DB.getAll('students');

            
            if (filters.consultantId) {
                students = students.filter(s => s.assignedConsultant === filters.consultantId);
            }
            if (filters.status) {
                students = students.filter(s => s.status === filters.status);
            }
            if (filters.country) {
                students = students.filter(s => s.country === filters.country);
            }

            return students;
        },

        async getById(id) {
            await API.delay();
            return DB.getById('students', id);
        },

        async update(id, data) {
            await API.delay();
            return DB.update('students', id, data);
        },

        async assignConsultant(studentId, consultantId) {
            await API.delay();
            const student = DB.update('students', studentId, { assignedConsultant: consultantId });
            
            
            const consultant = DB.getById('consultants', consultantId);
            if (!consultant.assignedStudents.includes(studentId)) {
                consultant.assignedStudents.push(studentId);
                consultant.performance.totalStudents = consultant.assignedStudents.length;
                consultant.performance.activeStudents = consultant.assignedStudents.filter(sid => {
                    const s = DB.getById('students', sid);
                    return s && s.status === 'active';
                }).length;
                DB.update('consultants', consultantId, consultant);
            }

            return student;
        }
    },

    
    consultants: {
        async getAll() {
            await API.delay();
            return DB.getAll('consultants');
        },

        async getById(id) {
            await API.delay();
            return DB.getById('consultants', id);
        },

        async create(data) {
            await API.delay();
            
            
            const user = DB.create('users', {
                email: data.email,
                password: data.password,
                role: 'consultant',
                isActive: true
            });

            
            const consultant = DB.create('consultants', {
                userId: user.id,
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                phone: data.phone,
                specialization: data.specialization || [],
                experience: data.experience || 0,
                assignedStudents: [],
                performance: {
                    totalStudents: 0,
                    activeStudents: 0,
                    successfulApplications: 0,
                    averageResponseTime: 0
                },
                availability: data.availability || 'available'
            });

            return consultant;
        },

        async update(id, data) {
            await API.delay();
            return DB.update('consultants', id, data);
        },

        async delete(id) {
            await API.delay();
            const consultant = DB.getById('consultants', id);
            
            
            if (consultant.assignedStudents && consultant.assignedStudents.length > 0) {
                consultant.assignedStudents.forEach(studentId => {
                    const student = DB.getById('students', studentId);
                    if (student) {
                        DB.update('students', studentId, { assignedConsultant: null });
                    }
                });
            }

            
            DB.update('users', consultant.userId, { isActive: false });

            return DB.delete('consultants', id);
        }
    },

    
    universities: {
        async getAll(filters = {}) {
            await API.delay();
            let universities = DB.getAll('universities');

            if (filters.country) {
                universities = universities.filter(u => u.country === filters.country);
            }
            if (filters.isActive !== undefined) {
                universities = universities.filter(u => u.isActive === filters.isActive);
            }

            return universities;
        },

        async getById(id) {
            await API.delay();
            return DB.getById('universities', id);
        },

        async create(data) {
            await API.delay();
            return DB.create('universities', data);
        },

        async update(id, data) {
            await API.delay();
            return DB.update('universities', id, data);
        },

        async delete(id) {
            await API.delay();
            
            const courses = DB.getByField('courses', 'universityId', id);
            courses.forEach(course => {
                DB.delete('courses', course.id);
            });

            return DB.delete('universities', id);
        }
    },

    
    courses: {
        async getAll(filters = {}) {
            await API.delay();
            let courses = DB.getAll('courses');

            if (filters.universityId) {
                courses = courses.filter(c => c.universityId === filters.universityId);
            }
            if (filters.degree) {
                courses = courses.filter(c => c.degree === filters.degree);
            }
            if (filters.isActive !== undefined) {
                courses = courses.filter(c => c.isActive === filters.isActive);
            }

            return courses;
        },

        async getById(id) {
            await API.delay();
            return DB.getById('courses', id);
        },

        async create(data) {
            await API.delay();
            return DB.create('courses', data);
        },

        async update(id, data) {
            await API.delay();
            return DB.update('courses', id, data);
        },

        async delete(id) {
            await API.delay();
            return DB.delete('courses', id);
        }
    },

    
    reports: {
        async getApplicationStatus(filters = {}) {
            await API.delay();
            let applications = DB.getAll('applications');

            
            if (filters.startDate) {
                applications = applications.filter(app => 
                    new Date(app.createdAt) >= new Date(filters.startDate)
                );
            }
            if (filters.endDate) {
                applications = applications.filter(app => 
                    new Date(app.createdAt) <= new Date(filters.endDate)
                );
            }

            
            const statusCount = {
                Draft: 0,
                Submitted: 0,
                Processing: 0,
                Accepted: 0,
                Rejected: 0,
                Withdrawn: 0
            };

            applications.forEach(app => {
                statusCount[app.status] = (statusCount[app.status] || 0) + 1;
            });

            return {
                total: applications.length,
                statusCount,
                applications: applications.map(app => API.applications.populateApplication(app))
            };
        },

        async getAcceptedOffers(filters = {}) {
            await API.delay();
            let applications = DB.getAll('applications').filter(app => app.status === 'Accepted');

            
            const byUniversity = {};
            applications.forEach(app => {
                const university = DB.getById('universities', app.universityId);
                if (university) {
                    if (!byUniversity[university.name]) {
                        byUniversity[university.name] = {
                            university: university,
                            count: 0,
                            applications: []
                        };
                    }
                    byUniversity[university.name].count++;
                    byUniversity[university.name].applications.push(
                        API.applications.populateApplication(app)
                    );
                }
            });

            return {
                total: applications.length,
                byUniversity: Object.values(byUniversity).sort((a, b) => b.count - a.count)
            };
        },

        async getConsultantPerformance(filters = {}) {
            await API.delay();
            const consultants = DB.getAll('consultants');
            const applications = DB.getAll('applications');

            const performance = consultants.map(consultant => {
                const consultantApps = applications.filter(app => app.consultantId === consultant.id);
                const acceptedApps = consultantApps.filter(app => app.status === 'Accepted');
                const successRate = consultantApps.length > 0 
                    ? ((acceptedApps.length / consultantApps.length) * 100).toFixed(1)
                    : 0;

                return {
                    consultant,
                    totalApplications: consultantApps.length,
                    acceptedApplications: acceptedApps.length,
                    successRate: parseFloat(successRate),
                    activeStudents: consultant.performance.activeStudents
                };
            });

            return performance.sort((a, b) => b.successRate - a.successRate);
        },

        async getRegistrationTrends(filters = {}) {
            await API.delay();
            const students = DB.getAll('students');

            
            const byMonth = {};
            students.forEach(student => {
                const date = new Date(student.createdAt);
                const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                
                if (!byMonth[monthKey]) {
                    byMonth[monthKey] = {
                        month: monthKey,
                        count: 0,
                        students: []
                    };
                }
                byMonth[monthKey].count++;
                byMonth[monthKey].students.push(student);
            });

            return {
                total: students.length,
                byMonth: Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month))
            };
        }
    }
};