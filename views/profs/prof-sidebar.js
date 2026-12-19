(function () {
    const nav = document.querySelector('.sidebar-nav');
    if (!nav) return;

    const current = (window.location.pathname.split('/').pop() || '').toLowerCase();
    const items = [
        { href: 'prof_dashboard.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>', label: 'Accueil' },
        { href: 'emploi.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>', label: 'Mon emploi' },
        { href: 'progression.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>', label: 'Progression' }
    ];

    nav.innerHTML = items.map((it) => {
        const isActive = current === it.href.toLowerCase();
        return `<a href="${it.href}" class="nav-item${isActive ? ' active' : ''}"><span class="icon">${it.icon}</span>${it.label}</a>`;
    }).join('');
})();
