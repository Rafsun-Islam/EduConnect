
import { Auth } from './auth.js';
import { Utils } from './common.js';

document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('registerForm');

    
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        
        const formData = {
            firstName: document.getElementById('firstName').value.trim(),
            lastName: document.getElementById('lastName').value.trim(),
            email: document.getElementById('email').value.trim(),
            phone: document.getElementById('phone').value.trim(),
            country: document.getElementById('country').value,
            password: document.getElementById('password').value,
            confirmPassword: document.getElementById('confirmPassword').value,
            inquiry: document.getElementById('inquiry').value.trim()
        };

        
        if (!formData.firstName || !formData.lastName || !formData.email || 
            !formData.country || !formData.password) {
            Utils.showMessage('message', 'Please fill in all required fields', 'error');
            return;
        }

        
        if (!Utils.validateEmail(formData.email)) {
            Utils.showMessage('message', 'Please enter a valid email address', 'error');
            return;
        }

        
        if (formData.password.length < 6) {
            Utils.showMessage('message', 'Password must be at least 6 characters', 'error');
            return;
        }

        
        if (formData.password !== formData.confirmPassword) {
            Utils.showMessage('message', 'Passwords do not match', 'error');
            return;
        }

        
        if (!document.getElementById('terms').checked) {
            Utils.showMessage('message', 'Please accept the terms and conditions', 'error');
            return;
        }

        try {
            
            const submitBtn = registerForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating Account...';

            
            const result = Auth.register(formData);

            if (result.success) {
                Utils.showMessage('message', 'Registration successful! You can now login with your credentials.', 'success');

                
                registerForm.reset();

                
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            } else {
                throw new Error('Registration failed');
            }

        } catch (error) {
            console.error('Registration error:', error);
            Utils.showMessage('message', error.message, 'error');
            
            
            const submitBtn = registerForm.querySelector('button[type="submit"]');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Account';
        }
    });

    
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirmPassword');

    confirmPassword.addEventListener('input', () => {
        if (password.value !== confirmPassword.value) {
            confirmPassword.setCustomValidity('Passwords do not match');
        } else {
            confirmPassword.setCustomValidity('');
        }
    });

    
    password.addEventListener('input', () => {
        const strength = getPasswordStrength(password.value);
        
    });

    console.log('✅ Register Page Loaded');
});


function getPasswordStrength(password) {
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 10) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;
    return strength;
}