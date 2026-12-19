(function () {
    const nav = document.querySelector('.sidebar-nav');
    if (!nav) return;

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const current = (window.location.pathname.split('/').pop() || '').toLowerCase();

    const baseItems = [
        { href: 'student_dashboard.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>', label: 'Accueil' },
        { href: 'emploi.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>', label: 'Mes emploi' },
        { href: 'evaluation.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>', label: 'Progression' }
    ];

    function render(items) {
        nav.innerHTML = items.map((it) => {
            const isActive = current === it.href.toLowerCase().split('/').pop();
            return `<a href="${it.href}" class="nav-item${isActive ? ' active' : ''}"><span class="icon">${it.icon}</span>${it.label}</a>`;
        }).join('');
    }

    async function init() {
        const items = [...baseItems];

        try {
            const idEtudiant = user.id_etudiant || user.id;
            if (idEtudiant) {
                const token = localStorage.getItem('token');
                const res = await fetch('/groupes/all', { headers: token ? { 'Authorization': `Bearer ${token}` } : {} });
                const data = await res.json();
                if (data.success && Array.isArray(data.data)) {
                    const isChef = data.data.some(g => Number(g.id_chef) === Number(idEtudiant));
                    if (isChef) {
                        items.push({ href: 'evaluerMatiere.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>', label: 'Evalier matier' });
                    }
                }
            }
        } catch (_) {
            // non bloquant
        }

        render(items);
    }

    init();
})();
