// ==UserScript==
// @name         Site Discovery v5
// @namespace    http://yourcompany.com/site-discovery
// @version      0.5
// @description  Interactive site mapping tool for red‑team reconnaissance (Tampermonkey)
// @author       Your Name
// @match        *://*/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';

    // ---------- Configuration ----------
    const STORAGE_KEY = 'siteDiscoveryData';
    const UI_ID = 'site-discovery-overlay';
    const PANEL_FRONT_ID = 'sd-panel-front';
    const PANEL_BACK_ID = 'sd-panel-back';
    const COLOR_SCHEME = {
        front: '#28a745',          // green for front‑end pages
        source: '#17a2b8',         // teal for source files
        dependency: '#ffc107',    // amber for dependencies
        database: '#6f42c1',      // purple for databases
        back: '#6f42c1',          // alias for back‑end panel
        sensitive: '#ff00ff'      // bright violet for sensitive items
    };

    // ---------- Utility Functions ----------
    function loadData() {
        const raw = GM_getValue(STORAGE_KEY, '{}');
        try { return JSON.parse(raw); } catch { return {}; }
    }

    function saveData(data) {
        GM_setValue(STORAGE_KEY, JSON.stringify(data));
    }

    function dedupeAdd(collection, item) {
        if (!collection.some(i => i.id === item.id)) {
            collection.push(item);
        }
    }

    // ---------- Hook Registry & Error Wrapper ----------
    const hookRegistry = [];
    function registerHook(name, fn) {
        try {
            fn();
            hookRegistry.push(name);
        } catch (e) {
            console.error('[SiteDiscovery] Hook error in', name, e);
        }
    }

    // ---------- Data Collection Hooks (wrapped with error handling) ----------
    // Capture globals
    function captureGlobals() {
        try {
            for (const key in window) {
                if (!Object.prototype.hasOwnProperty.call(window, key)) continue;
                const val = window[key];
                if (val && typeof val === 'object' && !Array.isArray(val)) {
                    const keys = Object.keys(val);
                    if (keys.length > 5) {
                        const objEntry = {
                            id: `${location.href}::${key}`,
                            type: 'object',
                            name: key,
                            keys: keys.slice(0, 10),
                            timestamp: Date.now()
                        };
                        dedupeAdd(siteData.front, objEntry);
                    }
                }
            }
        } catch (e) {
            console.error('[SiteDiscovery] captureGlobals error', e);
        }
    }

    // Network monitor
    function monitorNetwork() {
        try {
            const origOpen = XMLHttpRequest.prototype.open;
            XMLHttpRequest.prototype.open = function (method, url) {
                this.addEventListener('load', function () {
                    if (this.status === 200) {
                        const entry = {
                            id: url,
                            type: 'api',
                            method,
                            url,
                            status: this.status,
                            responseSnippet: this.responseText.slice(0, 200),
                            timestamp: Date.now()
                        };
                        dedupeAdd(siteData.back, entry);
                    }
                });
                return origOpen.apply(this, arguments);
            };
            const origFetch = window.fetch;
            window.fetch = function (resource, init = {}) {
                return origFetch.apply(this, arguments).then(resp => {
                    const clone = resp.clone();
                    clone.text().then(txt => {
                        if (resp.ok) {
                            const entry = {
                                id: resource.toString(),
                                type: 'fetch',
                                method: init.method || 'GET',
                                url: resource.toString(),
                                status: resp.status,
                                responseSnippet: txt.slice(0, 200),
                                timestamp: Date.now()
                            };
                            dedupeAdd(siteData.back, entry);
                        }
                    }).catch(() => { });
                    return resp;
                });
            };
        } catch (e) {
            console.error('[SiteDiscovery] monitorNetwork error', e);
        }
    }

    // Register the core hooks (they will run immediately and be listed in the registry)
    registerHook('captureGlobals', captureGlobals);
    registerHook('monitorNetwork', monitorNetwork);

    const siteData = loadData();
    // Ensure basic structure
    siteData.front = siteData.front || [];
    siteData.back = siteData.back || [];

    // Capture current URL as a front‑end page entry
    const pageEntry = {
        id: location.href,
        type: 'page',
        url: location.href,
        title: document.title,
        timestamp: Date.now()
    };
    dedupeAdd(siteData.front, pageEntry);

    
    
    // Save after collection
    saveData(siteData);

    // ---------- UI Construction ----------
    function createOverlay() {
        // If UI was previously minimized for this domain, start hidden
        const domainKey = 'sd_minimized_' + location.hostname;
        const wasMinimized = GM_getValue(domainKey, false);
        if (wasMinimized) {
            // Show only the restore button
            showRestoreButton();
            return;
        }
        if (document.getElementById(UI_ID)) return; // already exists
        const overlay = document.createElement('div');
        overlay.id = UI_ID;
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.right = '0';
        overlay.style.width = '400px';
        overlay.style.height = '100%';
        overlay.style.background = 'rgba(0,0,0,0.85)';
        overlay.style.zIndex = '999999';
        overlay.style.overflowY = 'auto';
        overlay.style.fontFamily = 'Arial, sans-serif';
        overlay.style.color = '#fff';
        overlay.style.padding = '10px';

        const header = document.createElement('div');
        header.style.textAlign = 'center';
        header.style.marginBottom = '10px';
        header.innerHTML = '<strong>Site Discovery v5</strong>';
        overlay.appendChild(header);

        const container = document.createElement('div');
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        overlay.appendChild(container);

        // Front‑end panel
        const frontPanel = document.createElement('div');
        frontPanel.id = PANEL_FRONT_ID;
        frontPanel.style.flex = '1';
        frontPanel.style.border = '1px solid #28a745';
        frontPanel.style.marginBottom = '5px';
        frontPanel.style.padding = '5px';
        frontPanel.innerHTML = '<div style="color:' + COLOR_SCHEME.front + '"><strong>Front‑End</strong></div>';
        container.appendChild(frontPanel);

        // Back‑end panel
        const backPanel = document.createElement('div');
        backPanel.id = PANEL_BACK_ID;
        backPanel.style.flex = '1';
        backPanel.style.border = '1px solid #6f42c1';
        backPanel.style.padding = '5px';
        backPanel.innerHTML = '<div style="color:' + COLOR_SCHEME.back + '"><strong>Back‑End</strong></div>';
        container.appendChild(backPanel);

        // Export button
        const exportBtn = document.createElement('button');
        exportBtn.textContent = 'Export JSON';
        exportBtn.style.marginTop = '10px';
        exportBtn.onclick = function() {
            const dataStr = JSON.stringify(siteData, null, 2);
            const blob = new Blob([dataStr], {type: 'application/json'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'site_discovery_' + Date.now() + '.json';
            a.click();
            URL.revokeObjectURL(url);
        };
        overlay.appendChild(exportBtn);

        // Close button
        const closeBtn = document.createElement('button');
        closeBtn.textContent = 'Minimize';
        closeBtn.style.marginTop = '5px';
        closeBtn.onclick = function() {
            overlay.remove();
            // When closed, treat as minimized and show restore button
            GM_setValue(domainKey, true);
            showRestoreButton();
        };
        overlay.appendChild(closeBtn);

        document.body.appendChild(overlay);
        renderTree();
        // Save that UI is not minimized
        GM_setValue(domainKey, false);
    }

    // ---------- Tree Rendering ----------
    function renderTree() {
        const frontPanel = document.getElementById(PANEL_FRONT_ID);
        const backPanel = document.getElementById(PANEL_BACK_ID);
        if (!frontPanel || !backPanel) return;
        // Clear previous entries
        frontPanel.innerHTML = '<div style="color:' + COLOR_SCHEME.front + '"><strong>Front‑End</strong></div>';
        backPanel.innerHTML = '<div style="color:' + COLOR_SCHEME.back + '"><strong>Back‑End</strong></div>';

        function createItem(entry) {
            const div = document.createElement('div');
            div.textContent = entry.title || entry.url || entry.id || entry.name || 'unknown';
            div.style.cursor = 'pointer';
            // Color based on type
            let col = '#fff';
            if (entry.type === 'page') col = COLOR_SCHEME.front;
            else if (entry.type === 'object') col = COLOR_SCHEME.source;
            else if (entry.type === 'api' || entry.type === 'fetch') col = COLOR_SCHEME.dependency;
            else if (entry.type === 'sensitive') col = COLOR_SCHEME.sensitive;
            div.style.color = col;
            // Hover preview
            div.title = JSON.stringify(entry, null, 1);
            return div;
        }

        siteData.front.forEach(e => frontPanel.appendChild(createItem(e)));
        siteData.back.forEach(e => backPanel.appendChild(createItem(e)));
    }

    // Example: register existing hooks via the registry (kept for backward compatibility)
    registerHook('captureGlobals', captureGlobals);
    registerHook('monitorNetwork', monitorNetwork);

    // ---------- Show Restore Button ----------
    function showRestoreButton() {
        const btnId = 'sd-restore-btn';
        if (document.getElementById(btnId)) return;
        const btn = document.createElement('button');
        btn.id = btnId;
        btn.textContent = 'Site Discovery';
        Object.assign(btn.style, {
            position: 'fixed',
            bottom: '10px',
            right: '10px',
            zIndex: 999999,
            background: '#28a745',
            color: '#fff',
            border: 'none',
            padding: '5px 10px',
            cursor: 'pointer',
            borderRadius: '4px'
        });
        btn.onclick = function () {
            btn.remove();
            GM_setValue('sd_minimized_' + location.hostname, false);
            createOverlay();
        };
        document.body.appendChild(btn);
    }

    // ---------- Menu Commands ----------
    GM_registerMenuCommand('Toggle Site Discovery UI', function() {
        const existing = document.getElementById(UI_ID);
        if (existing) existing.remove(); else createOverlay();
    });

    // Auto‑show UI on first load (now enabled)
    createOverlay();
})();
