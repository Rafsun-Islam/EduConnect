
import { Auth } from './auth.js';
import { Utils } from './common.js';

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const messageEl = document.getElementById('message');

    
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value.trim().toLowerCase();
        const password = document.getElementById('password').value;

        
        if (!email || !password) {
            Utils.showMessage('message', 'Please enter email and password', 'error');
            return;
        }

        
        if (!Utils.validateEmail(email)) {
            Utils.showMessage('message', 'Please enter a valid email address', 'error');
            return;
        }

        try {
            
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Logging in...';

            
            const session = Auth.login(email, password);

            Utils.showMessage('message', 'Login successful! Redirecting...', 'success');

            
            setTimeout(() => {
                switch (session.user.role) {
                    case 'student':
                        window.location.href = 'student/dashboard.html';
                        break;
                    case 'consultant':
                        window.location.href = 'consultant/dashboard.html';
                        break;
                    case 'admin':
                        window.location.href = 'admin/dashboard.html';
                        break;
                    default:
                        window.location.href = 'index.html';
                }
            }, 1000);

        } catch (error) {
            console.error('Login error:', error);
            Utils.showMessage('message', error.message, 'error');
            
            
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Login';
        }
    });

    
    const passwordInput = document.getElementById('password');
    const showPasswordBtn = document.createElement('button');
    showPasswordBtn.type = 'button';
    showPasswordBtn.textContent = '👁️';
    showPasswordBtn.style.cssText = 'position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; font-size: 1.2rem;';
    
    
    passwordInput.parentElement.style.position = 'relative';
    
    
    
    showPasswordBtn.addEventListener('click', () => {
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            showPasswordBtn.textContent = '🙈';
        } else {
            passwordInput.type = 'password';
            showPasswordBtn.textContent = '👁️';
        }
    });

    console.log('✅ Login Page Loaded');
});