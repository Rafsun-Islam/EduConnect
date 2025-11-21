
import { DB } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
    
    DB.init();

    
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    
    const observerOptions = {
        threshold: 0.5
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate');
            }
        });
    }, observerOptions);

    
    document.querySelectorAll('.stat-item h3').forEach(stat => {
        observer.observe(stat);
    });

    console.log('✅ EduConnect Home Page Loaded');
});