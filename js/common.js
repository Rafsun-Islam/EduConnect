
import { Auth } from './auth.js';

export const Utils = {
    
    showMessage(elementId, message, type = 'info') {
        const messageEl = document.getElementById(elementId);
        if (messageEl) {
            messageEl.textContent = message;
            messageEl.className = `message ${type}`;
            messageEl.classList.remove('hidden');

            
            setTimeout(() => {
                messageEl.classList.add('hidden');
            }, 5000);
        }
    },

    
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    },

    
    formatCurrency(amount, currency = 'USD') {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency
        }).format(amount);
    },

    
    getStatusClass(status) {
        const statusMap = {
            'Draft': 'badge-secondary',
            'Submitted': 'badge-primary',
            'Processing': 'badge-warning',
            'Accepted': 'badge-success',
            'Rejected': 'badge-danger',
            'Pending': 'badge-warning',
            'In Progress': 'badge-primary',
            'Resolved': 'badge-success',
            'Closed': 'badge-secondary',
            'active': 'badge-success',
            'inactive': 'badge-danger'
        };
        return statusMap[status] || 'badge-secondary';
    },

    
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    
    validateForm(formId) {
        const form = document.getElementById(formId);
        if (!form) return false;

        const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
        let isValid = true;

        inputs.forEach(input => {
            if (!input.value.trim()) {
                isValid = false;
                input.classList.add('error');
            } else {
                input.classList.remove('error');
            }
        });

        return isValid;
    },

    
    updateNavbar() {
        const user = Auth.getCurrentUser();
        if (!user) return;

        
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu) {
            const userInfo = document.createElement('li');
            userInfo.innerHTML = `
                <span style="color: var(--primary-color);">
                    👤 ${user.profile ? user.profile.firstName : user.user.email}
                </span>
            `;
            navMenu.appendChild(userInfo);

            const logoutBtn = document.createElement('li');
            logoutBtn.innerHTML = `<a href="#" id="logoutBtn" class="btn btn-danger btn-small">Logout</a>`;
            navMenu.appendChild(logoutBtn);

            document.getElementById('logoutBtn').addEventListener('click', (e) => {
                e.preventDefault();
                Auth.logout();
            });
        }
    },

    
    confirm(message) {
        return window.confirm(message);
    },

    
    showLoading(containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = '<div class="spinner"></div>';
        }
    },

    
    hideLoading(containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            const spinner = container.querySelector('.spinner');
            if (spinner) spinner.remove();
        }
    }
};