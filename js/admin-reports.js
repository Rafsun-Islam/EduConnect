
import { Auth } from './auth.js';
import { DB } from './storage.js';
import { API } from './api.js';
import { Utils } from './common.js';

let currentReportType = null;

document.addEventListener('DOMContentLoaded', async () => {
    
    if (!Auth.requireAuth() || !Auth.hasRole('admin')) {
        return;
    }

    setupEventListeners();
    populateFilters();
    console.log('✅ Admin Reports Page Loaded');
});

function setupEventListeners() {
    
    document.querySelectorAll('.report-type-card').forEach(card => {
        card.addEventListener('click', function() {
            selectReportType(this.dataset.report);
        });
    });

    
    document.getElementById('generateReport').addEventListener('click', generateReport);

    
    document.getElementById('resetReport').addEventListener('click', resetReport);

    
    document.getElementById('exportPDF')?.addEventListener('click', () => exportReport('pdf'));
    document.getElementById('exportExcel')?.addEventListener('click', () => exportReport('excel'));
    document.getElementById('printReport')?.addEventListener('click', printReport);

    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            Auth.logout();
        }
    });
}

function populateFilters() {
    
    const consultants = DB.getAll('consultants');
    const consultantFilter = document.getElementById('reportConsultant');
    
    consultants.forEach(consultant => {
        const option = document.createElement('option');
        option.value = consultant.id;
        option.textContent = `${consultant.firstName} ${consultant.lastName}`;
        consultantFilter.appendChild(option);
    });
}

function selectReportType(reportType) {
    currentReportType = reportType;
    
    
    document.querySelectorAll('.report-type-card').forEach(card => {
        card.classList.remove('active');
    });
    document.querySelector(`[data-report="${reportType}"]`).classList.add('active');
    
    
    document.getElementById('reportFilters').style.display = 'block';
    document.getElementById('reportResults').style.display = 'none';
}

async function generateReport() {
    if (!currentReportType) {
        Utils.showMessage('message', 'Please select a report type', 'error');
        return;
    }

    const filters = {
        startDate: document.getElementById('startDate').value,
        endDate: document.getElementById('endDate').value,
        status: document.getElementById('reportStatus').value,
        consultantId: document.getElementById('reportConsultant').value
    };

    try {
        let reportData;
        let reportTitle;

        switch (currentReportType) {
            case 'application-status':
                reportData = await API.reports.getApplicationStatus(filters);
                reportTitle = 'Application Status Report';
                displayApplicationStatusReport(reportData);
                break;

            case 'accepted-offers':
                reportData = await API.reports.getAcceptedOffers(filters);
                reportTitle = 'Accepted Offers Report';
                displayAcceptedOffersReport(reportData);
                break;

            case 'consultant-performance':
                reportData = await API.reports.getConsultantPerformance(filters);
                reportTitle = 'Consultant Performance Report';
                displayConsultantPerformanceReport(reportData);
                break;

            case 'registration-trends':
                reportData = await API.reports.getRegistrationTrends(filters);
                reportTitle = 'Registration Trends Report';
                displayRegistrationTrendsReport(reportData);
                break;

            default:
                Utils.showMessage('message', 'Invalid report type', 'error');
                return;
        }

        document.getElementById('reportTitle').textContent = reportTitle;
        document.getElementById('reportResults').style.display = 'block';
        
        
        document.getElementById('reportResults').scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        console.error('Error generating report:', error);
        Utils.showMessage('message', 'Error generating report', 'error');
    }
}

function displayApplicationStatusReport(data) {
    const content = document.getElementById('reportContent');
    
    content.innerHTML = `
        <div class="summary-stats">
            <div class="summary-stat-card">
                <div class="summary-stat-value">${data.total}</div>
                <div class="summary-stat-label">Total Applications</div>
            </div>
            <div class="summary-stat-card">
                <div class="summary-stat-value">${data.statusCount.Accepted || 0}</div>
                <div class="summary-stat-label">Accepted</div>
            </div>
            <div class="summary-stat-card">
                <div class="summary-stat-value">${data.statusCount.Processing || 0}</div>
                <div class="summary-stat-label">Processing</div>
            </div>
            <div class="summary-stat-card">
                <div class="summary-stat-value">${data.statusCount.Rejected || 0}</div>
                <div class="summary-stat-label">Rejected</div>
            </div>
        </div>

        <div class="status-distribution">
            <div class="status-item draft">
                <div class="status-count">${data.statusCount.Draft || 0}</div>
                <div class="status-label">Draft</div>
            </div>
            <div class="status-item">
                <div class="status-count">${data.statusCount.Submitted || 0}</div>
                <div class="status-label">Submitted</div>
            </div>
            <div class="status-item processing">
                <div class="status-count">${data.statusCount.Processing || 0}</div>
                <div class="status-label">Processing</div>
            </div>
            <div class="status-item accepted">
                <div class="status-count">${data.statusCount.Accepted || 0}</div>
                <div class="status-label">Accepted</div>
            </div>
            <div class="status-item rejected">
                <div class="status-count">${data.statusCount.Rejected || 0}</div>
                <div class="status-label">Rejected</div>
            </div>
        </div>

        <h3 style="margin-top: 2rem;">Detailed Applications</h3>
        <div class="report-table">
            <table class="table">
                <thead>
                    <tr>
                        <th>Student</th>
                        <th>University</th>
                        <th>Course</th>
                        <th>Status</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.applications.map(app => `
                        <tr>
                            <td>${app.student.firstName} ${app.student.lastName}</td>
                            <td>${app.university.name}</td>
                            <td>${app.course.name}</td>
                            <td><span class="badge ${Utils.getStatusClass(app.status)}">${app.status}</span></td>
                            <td>${Utils.formatDate(app.createdAt)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function displayAcceptedOffersReport(data) {
    const content = document.getElementById('reportContent');
    
    content.innerHTML = `
        <div class="summary-stats">
            <div class="summary-stat-card">
                <div class="summary-stat-value">${data.total}</div>
                <div class="summary-stat-label">Total Accepted Offers</div>
            </div>
            <div class="summary-stat-card">
                <div class="summary-stat-value">${data.byUniversity.length}</div>
                <div class="summary-stat-label">Universities</div>
            </div>
        </div>

        <h3 style="margin-top: 2rem;">Top Universities by Acceptances</h3>
        <div class="university-rankings">
            ${data.byUniversity.map((item, index) => `
                <div class="ranking-item">
                    <div class="ranking-position ${index < 3 ? 'top' : ''}">${index + 1}</div>
                    <div class="ranking-info">
                        <div class="ranking-name">${item.university.name}</div>
                        <div class="ranking-stats">${item.university.city}, ${item.university.country}</div>
                    </div>
                    <div class="ranking-count">${item.count}</div>
                </div>
            `).join('')}
        </div>
    `;
}

function displayConsultantPerformanceReport(data) {
    const content = document.getElementById('reportContent');
    
    content.innerHTML = `
        <h3>Consultant Performance Summary</h3>
        <div class="report-table">
            <table class="table">
                <thead>
                    <tr>
                        <th>Consultant</th>
                        <th>Total Applications</th>
                        <th>Accepted</th>
                        <th>Success Rate</th>
                        <th>Active Students</th>
                        <th>Rating</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(item => `
                        <tr>
                            <td>${item.consultant.firstName} ${item.consultant.lastName}</td>
                            <td>${item.totalApplications}</td>
                            <td>${item.acceptedApplications}</td>
                            <td>
                                <strong style="color: var(--success-color);">${item.successRate}%</strong>
                            </td>
                            <td>${item.activeStudents}</td>
                            <td>
                                <div class="performance-rating">
                                    <span class="rating-stars">${'⭐'.repeat(Math.min(5, Math.ceil(item.successRate / 20)))}</span>
                                    <span class="rating-value">${(item.successRate / 20).toFixed(1)}/5</span>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function displayRegistrationTrendsReport(data) {
    const content = document.getElementById('reportContent');
    
    content.innerHTML = `
        <div class="summary-stats">
            <div class="summary-stat-card">
                <div class="summary-stat-value">${data.total}</div>
                <div class="summary-stat-label">Total Registrations</div>
            </div>
            <div class="summary-stat-card">
                <div class="summary-stat-value">${data.byMonth.length}</div>
                <div class="summary-stat-label">Months Tracked</div>
            </div>
        </div>

        <h3 style="margin-top: 2rem;">Monthly Registration Trends</h3>
        <div class="chart-container">
            <div class="chart-placeholder">
                <p>📊 Chart visualization would be displayed here</p>
                <p style="font-size: 0.875rem; color: var(--text-secondary);">
                    In a production environment, integrate Chart.js or similar library
                </p>
            </div>
        </div>

        <h3 style="margin-top: 2rem;">Detailed Monthly Data</h3>
        <div class="report-table">
            <table class="table">
                <thead>
                    <tr>
                        <th>Month</th>
                        <th>Registrations</th>
                        <th>Trend</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.byMonth.map((item, index) => {
                        const previousCount = index > 0 ? data.byMonth[index - 1].count : item.count;
                        const change = item.count - previousCount;
                        const trend = change > 0 ? 'up' : change < 0 ? 'down' : 'same';
                        
                        return `
                            <tr>
                                <td>${item.month}</td>
                                <td><strong>${item.count}</strong></td>
                                <td>
                                    ${trend === 'up' ? `<span style="color: var(--success-color);">↑ +${change}</span>` : ''}
                                    ${trend === 'down' ? `<span style="color: var(--danger-color);">↓ ${change}</span>` : ''}
                                    ${trend === 'same' ? `<span style="color: var(--text-secondary);">→ No change</span>` : ''}
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function resetReport() {
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    document.getElementById('reportStatus').value = '';
    document.getElementById('reportConsultant').value = '';
    
    document.querySelectorAll('.report-type-card').forEach(card => {
        card.classList.remove('active');
    });
    
    document.getElementById('reportFilters').style.display = 'none';
    document.getElementById('reportResults').style.display = 'none';
    
    currentReportType = null;
}

function exportReport(format) {
    if (format === 'pdf') {
        alert('PDF Export: In a production app, this would generate a PDF using jsPDF library');
    } else if (format === 'excel') {
        alert('Excel Export: In a production app, this would generate an Excel file using SheetJS library');
    }
    Utils.showMessage('message', `Report export to ${format.toUpperCase()} initiated`, 'info');
}

function printReport() {
    window.print();
}