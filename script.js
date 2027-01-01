// ============================================================================
// SwiftFlame Gas • Complete Cloud Storefront Logic (100% Matched to index.html)
// ============================================================================

let stations = {};
let activeBranchSlug = '';
let currentOrderType = 'refill'; // 'refill' or 'new'
let cart = JSON.parse(localStorage.getItem('swiftflame_cart') || '[]');
let currentUser = JSON.parse(localStorage.getItem('swiftflame_current_user') || 'null');
let customerGpsUrl = '';
let activeTrackedOrder = null;
let activeOrderChannel = null;
let deferredInstallPrompt = null;

// ============================================================================
// PWA SERVICE WORKER REGISTRATION & INSTALL PROMPT
// ============================================================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function (err) {
            console.warn('Service Worker registration failed:', err);
        });
    });
}

window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    const installBtn = document.getElementById('pwaInstallBtn');
    if (installBtn) installBtn.classList.remove('hidden');
});

async function triggerPwaInstall() {
    if (!deferredInstallPrompt) {
        alert('To install SwiftFlame: tap your browser menu (⋮ or Share) and select "Add to Home Screen".');
        return;
    }
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    const installBtn = document.getElementById('pwaInstallBtn');
    if (installBtn) installBtn.classList.add('hidden');
}

// Brand pricing & sizes for all 6 brands in #brand-select
const brandCatalogMap = {
    'TotalEnergies': [
        { id: 'total-6', brand: 'TotalEnergies', size: '6kg', refill: 1380, newCyl: 4300, badge: 'Popular • Meko' },
        { id: 'total-13', brand: 'TotalEnergies', size: '13kg', refill: 2900, newCyl: 6900, badge: 'Best Seller' },
        { id: 'total-22', brand: 'TotalEnergies', size: '22.5kg', refill: 4950, newCyl: 10800, badge: 'Hotels / Cafes' },
        { id: 'total-50', brand: 'TotalEnergies', size: '50kg', refill: 10500, newCyl: 19800, badge: 'Commercial' }
    ],
    'K-Gas': [
        { id: 'kgas-6', brand: 'K-Gas', size: '6kg', refill: 1350, newCyl: 4200, badge: 'Popular • Meko' },
        { id: 'kgas-13', brand: 'K-Gas', size: '13kg', refill: 2850, newCyl: 6800, badge: 'Best Seller' },
        { id: 'kgas-22', brand: 'K-Gas', size: '22.5kg', refill: 4850, newCyl: 10500, badge: 'Hotels / Cafes' },
        { id: 'kgas-50', brand: 'K-Gas', size: '50kg', refill: 10400, newCyl: 19500, badge: 'Commercial' }
    ],
    'ProGas': [
        { id: 'progas-6', brand: 'ProGas', size: '6kg', refill: 1340, newCyl: 4100, badge: 'Popular' },
        { id: 'progas-13', brand: 'ProGas', size: '13kg', refill: 2800, newCyl: 6500, badge: 'Best Seller' },
        { id: 'progas-22', brand: 'ProGas', size: '22.5kg', refill: 4800, newCyl: 10200, badge: 'Hotels / Cafes' },
        { id: 'progas-50', brand: 'ProGas', size: '50kg', refill: 10200, newCyl: 19000, badge: 'Commercial' }
    ],
    'Afrigas': [
        { id: 'afrigas-6', brand: 'Afrigas', size: '6kg', refill: 1350, newCyl: 4150, badge: 'Popular' },
        { id: 'afrigas-13', brand: 'Afrigas', size: '13kg', refill: 2820, newCyl: 6600, badge: 'Best Seller' },
        { id: 'afrigas-22', brand: 'Afrigas', size: '22.5kg', refill: 4820, newCyl: 10300, badge: 'Hotels / Cafes' },
        { id: 'afrigas-50', brand: 'Afrigas', size: '50kg', refill: 10300, newCyl: 19200, badge: 'Commercial' }
    ],
    'Rubis Gas': [
        { id: 'rubis-6', brand: 'Rubis Gas', size: '6kg', refill: 1360, newCyl: 4250, badge: 'Popular' },
        { id: 'rubis-13', brand: 'Rubis Gas', size: '13kg', refill: 2880, newCyl: 6750, badge: 'Best Seller' },
        { id: 'rubis-22', brand: 'Rubis Gas', size: '22.5kg', refill: 4900, newCyl: 10600, badge: 'Hotels / Cafes' },
        { id: 'rubis-50', brand: 'Rubis Gas', size: '50kg', refill: 10450, newCyl: 19600, badge: 'Commercial' }
    ],
    'MenGas': [
        { id: 'mengas-6', brand: 'MenGas', size: '6kg', refill: 1320, newCyl: 4000, badge: 'Value' },
        { id: 'mengas-13', brand: 'MenGas', size: '13kg', refill: 2780, newCyl: 6400, badge: 'Best Seller' },
        { id: 'mengas-22', brand: 'MenGas', size: '22.5kg', refill: 4750, newCyl: 10000, badge: 'Hotels / Cafes' },
        { id: 'mengas-50', brand: 'MenGas', size: '50kg', refill: 10100, newCyl: 18800, badge: 'Commercial' }
    ]
};

function renderBranchOfflineScreen(branchName) {
    document.body.innerHTML = `
      <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#020617;color:#f8fafc;font-family:sans-serif;padding:24px;text-align:center;">
        <div style="max-width:420px;background:#0f172a;border:1px solid #1e293b;border-radius:20px;padding:32px;">
          <div style="font-size:40px;margin-bottom:12px;">⏸️</div>
          <h1 style="font-size:20px;font-weight:800;margin-bottom:8px;">${branchName} is Temporarily Offline</h1>
          <p style="font-size:13px;color:#94a3b8;line-height:1.5;margin-bottom:18px;">
            Online ordering for this gas depot is currently paused. Please check back later or contact the station directly.
          </p>
          <a href="index.html" style="display:inline-block;background:#ea580c;color:#ffffff;font-weight:700;font-size:13px;padding:10px 18px;border-radius:10px;text-decoration:none;">
            View Active Depots
          </a>
        </div>
      </div>
    `;
}

function normalizeSizeKey(rawSize) {
    const clean = String(rawSize || '').toLowerCase().replace(/\s+/g, '');
    if (!clean) return '';
    return clean.endsWith('kg') ? clean : clean + 'kg';
}

function getBranchCatalogForBrand(brand) {
    const baseItems = brandCatalogMap[brand] || brandCatalogMap['TotalEnergies'] || [];
    const activeStation = Array.isArray(stations)
        ? stations.find(s => s.slug === activeBranchSlug)
        : (stations && stations[activeBranchSlug]) || Object.values(stations || {}).find(s => s.slug === activeBranchSlug);

    const branchInventory = activeStation?.inventory || [];
    const branchPrices = activeStation?.stationPrices || [];

    return baseItems.map(item => {
        const targetSize = normalizeSizeKey(item.size);

        // 1. Check brand-specific inventory table match first
        const invMatch = branchInventory.find(inv =>
            (!inv.brand || inv.brand.toLowerCase() === brand.toLowerCase()) &&
            normalizeSizeKey(inv.size_kg || inv.cylinder_size || inv.size) === targetSize
        );

        // 2. Check station_prices table match (by cylinder size across brands)
        const priceMatch = branchPrices.find(sp =>
            normalizeSizeKey(sp.size_kg || sp.cylinder_size || sp.size) === targetSize
        );

        const source = invMatch || priceMatch;
        if (!source) return item;

        const liveRefill = Number(source.refill_price ?? source.price);
        const liveNewCyl = Number(source.new_cylinder_price ?? source.new_price);

        return {
            ...item,
            refill: liveRefill > 0 ? liveRefill : item.refill,
            newCyl: liveNewCyl > 0 ? liveNewCyl : item.newCyl
        };
    });
}

// ============================================================================
// SYNC LIVE STATION PRICES FROM SUPABASE (station_prices + inventory)
// ============================================================================
async function syncBranchPricesFromCloud(slug) {
    const station = stations[slug];
    if (!station || !station.id || typeof supabaseClient === 'undefined') return;

    try {
        const [pricesRes, invRes] = await Promise.all([
            supabaseClient
                .from('station_prices')
                .select('size_kg, refill_price, new_price')
                .eq('tenant_id', station.id),
            supabaseClient
                .from('inventory')
                .select('*')
                .eq('tenant_id', station.id)
        ]);

        if (!pricesRes.error && Array.isArray(pricesRes.data)) {
            station.stationPrices = pricesRes.data;
        }
        if (!invRes.error && Array.isArray(invRes.data)) {
            station.inventory = invRes.data;
        }
    } catch (err) {
        console.warn('Could not sync cloud prices for station:', slug, err);
    }

    if (activeBranchSlug === slug) {
        renderProducts();
    }
}

// ============================================================================
// GPS DISTANCE FILTERING HELPERS (HAVERSINE)
// ============================================================================
function getDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function populateStationDropdowns(stationList) {
    const selectIds = ['station-select', 'reg-branch', 'auth-rider-branch'];
    const optionsHtml = stationList.map(function (s) {
        const distLabel = (typeof s.distanceKm === 'number')
            ? ' (' + s.distanceKm.toFixed(1) + ' km away)'
            : '';
        return '<option value="' + s.slug + '">' + s.name + distLabel + '</option>';
    }).join('');

    selectIds.forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.innerHTML = optionsHtml;
    });
}

async function filterStationsByUserLocation(allStationsList, requestedSlug) {
    // If a direct ?shop=slug link was opened, always honor it first
    if (requestedSlug && stations[requestedSlug]) {
        populateStationDropdowns(allStationsList);
        await changeStation(requestedSlug);
        return;
    }

    if (!navigator.geolocation) {
        populateStationDropdowns(allStationsList);
        await changeStation(allStationsList[0].slug);
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async function (pos) {
            const userLat = pos.coords.latitude;
            const userLng = pos.coords.longitude;
            customerGpsUrl = 'https://www.google.com/maps?q=' + userLat.toFixed(6) + ',' + userLng.toFixed(6);

            // Calculate distance to each shop that has coordinates
            const nearbyStations = allStationsList
                .map(function (s) {
                    if (s.latitude == null || s.longitude == null) return null;
                    const dist = getDistanceKm(userLat, userLng, s.latitude, s.longitude);
                    return Object.assign({}, s, { distanceKm: dist });
                })
                .filter(function (s) {
                    return s && s.distanceKm <= (s.deliveryRadiusKm || 10);
                })
                .sort(function (a, b) {
                    return a.distanceKm - b.distanceKm;
                });

            if (nearbyStations.length > 0) {
                populateStationDropdowns(nearbyStations);
                await changeStation(nearbyStations[0].slug);
            } else {
                // No shop within radius: fallback to all shops sorted by distance (if coords exist)
                const fallbackSorted = allStationsList.map(function (s) {
                    if (s.latitude == null || s.longitude == null) return s;
                    return Object.assign({}, s, {
                        distanceKm: getDistanceKm(userLat, userLng, s.latitude, s.longitude)
                    });
                }).sort(function (a, b) {
                    return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
                });

                populateStationDropdowns(fallbackSorted);
                await changeStation(fallbackSorted[0].slug);
                alert('📍 No gas depots found within 10 km of your location. Showing the closest available stations instead.');
            }
        },
        async function () {
            // Permission denied / timeout: show all stations as fallback
            populateStationDropdowns(allStationsList);
            await changeStation(allStationsList[0].slug);
        },
        { enableHighAccuracy: true, timeout: 8000 }
    );
}

// ============================================================================
// 1. INITIALIZE CLOUD TENANTS & STATION SWITCHER (changeStation)
// ============================================================================
async function initStorefront() {
    updateAuthUI();
    renderCart();
    renderProducts();

    const brandSelect = document.getElementById('brand-select');
    if (brandSelect) {
        brandSelect.addEventListener('change', renderProducts);
    }

    try {
        if (typeof SwiftFlameDB === 'undefined') return;

        const params = new URLSearchParams(window.location.search);
        const requestedSlug = (params.get('shop') || params.get('station') || '').trim().toLowerCase();

        if (requestedSlug && typeof supabaseClient !== 'undefined') {
            const { data: requestedTenant } = await supabaseClient
                .from('tenants')
                .select('name, slug, is_active')
                .ilike('slug', requestedSlug)
                .maybeSingle();

            if (requestedTenant && requestedTenant.is_active === false) {
                renderBranchOfflineScreen(requestedTenant.name);
                return;
            }
        }

        const activeTenants = await SwiftFlameDB.getTenants(true);
        stations = {};

        activeTenants.forEach(function (t) {
            stations[t.slug] = {
                id: t.id,
                slug: t.slug,
                name: t.name,
                isActive: t.is_active !== false,
                whatsapp: t.whatsapp_number || t.whatsapp || '254700123456',
                hotline: t.hotline || t.whatsapp_number || '0700 123 456',
                mpesaType: t.mpesa_type || 'Buy Goods Till',
                mpesaAccount: t.mpesa_till || t.mpesa_account || '8459201',
                accountName: t.account_name || t.name.toUpperCase(),
                subscriptionTier: String(t.subscription_tier || t.subscription_plan || 'starter').toLowerCase(),
                latitude: t.latitude !== null && t.latitude !== undefined ? Number(t.latitude) : null,
                longitude: t.longitude !== null && t.longitude !== undefined ? Number(t.longitude) : null,
                deliveryRadiusKm: Number(t.delivery_radius_km) || 10,
                stationPrices: [],
                inventory: [],
                zones: Array.isArray(t.zones)
                    ? t.zones
                    : (t.delivery_estates ? t.delivery_estates.split(',').map(s => s.trim()).filter(Boolean) : ['Westlands', 'Kilimani', 'Kileleshwa', 'Lavington'])
            };
        });

        const allStationsList = Object.values(stations);
        if (allStationsList.length > 0) {
            await filterStationsByUserLocation(allStationsList, requestedSlug);
        }
    } catch (err) {
        console.error('Error loading cloud branches:', err);
    }
}

async function changeStation(slug) {
    if (!stations[slug]) return;
    const s = stations[slug];

    if (s.isActive === false) {
        renderBranchOfflineScreen(s.name);
        return;
    }

    activeBranchSlug = slug;

    const selectEl = document.getElementById('station-select');
    if (selectEl) selectEl.value = slug;

    const setText = function (id, text) {
        const el = document.getElementById(id);
        if (el) el.innerText = text;
    };

    setText('station-banner-name', s.name);
    setText('station-hotline', s.hotline);
    setText('station-hero-pill', '⚡ Active Branch: ' + s.name + ' • Digital Scale Verified');
    setText('order-branch-name', s.name);
    setText('coverage-branch-name', s.name);
    setText('cart-branch-label', 'Dispatching from: ' + s.name + ' (' + s.mpesaType + ': ' + s.mpesaAccount + ')');
    setText('station-manager-label', 'Assigned Dispatch Depot • ' + s.name);

    const callBtn = document.getElementById('station-call-btn');
    if (callBtn) callBtn.href = 'tel:+' + s.whatsapp.replace(/\D/g, '');

    // 1. Render fallback local zones immediately so there's no blank flash
    const zonesGrid = document.getElementById('station-zones-grid');
    const renderZones = function (zonesList) {
        if (!zonesGrid) return;
        if (!zonesList || !zonesList.length) {
            zonesGrid.innerHTML = '<div class="col-span-full text-slate-400">No active delivery zones listed yet.</div>';
            return;
        }
        zonesGrid.innerHTML = zonesList.map(function (z) {
            return '<div class="bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-200 font-semibold flex items-center gap-2">📍 ' + z + '</div>';
        }).join('');
    };

    renderZones(s.zones);

    // 2. Fetch live delivery_zones from Supabase `tenants` table
    try {
        const tenantKey = s.tenantId || s.id || slug;
        const { data, error } = await supabaseClient
            .from('tenants')
            .select('delivery_zones')
            .eq(s.tenantId || s.id ? 'id' : 'slug', tenantKey)
            .maybeSingle();

        if (!error && Array.isArray(data?.delivery_zones) && data.delivery_zones.length > 0) {
            s.zones = data.delivery_zones;
            renderZones(data.delivery_zones);
        }
    } catch (err) {
        console.warn('Could not sync delivery zones from cloud:', err.message);
    }

    await syncBranchPricesFromCloud(slug);
}

// ============================================================================
// 2. ORDER TYPE TOGGLE & PRODUCT GRID (#product-grid)
// ============================================================================
function setOrderType(type) {
    currentOrderType = type === 'new' ? 'new' : 'refill';

    const refillBtn = document.getElementById('btn-refill');
    const newBtn = document.getElementById('btn-new');

    if (refillBtn && newBtn) {
        if (currentOrderType === 'refill') {
            refillBtn.className = 'flex-1 md:flex-none px-5 py-2.5 rounded-lg text-sm font-bold bg-orange-600 text-white transition';
            newBtn.className = 'flex-1 md:flex-none px-5 py-2.5 rounded-lg text-sm font-bold text-slate-600 hover:text-slate-900 transition';
        } else {
            newBtn.className = 'flex-1 md:flex-none px-5 py-2.5 rounded-lg text-sm font-bold bg-orange-600 text-white transition';
            refillBtn.className = 'flex-1 md:flex-none px-5 py-2.5 rounded-lg text-sm font-bold text-slate-600 hover:text-slate-900 transition';
        }
    }

    renderProducts();
}

function renderProducts() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    const brandSelect = document.getElementById('brand-select');
    const brand = brandSelect ? brandSelect.value : 'TotalEnergies';
    const items = getBranchCatalogForBrand(brand);
    const typeLabel = currentOrderType === 'refill' ? 'Gas Refill (Swap)' : 'New Complete Cylinder';

    grid.innerHTML = items.map(function (item) {
        const price = currentOrderType === 'refill' ? item.refill : item.newCyl;
        return (
            '<div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-orange-500 transition flex flex-col justify-between gap-4">' +
                '<div>' +
                    '<div class="flex justify-between items-center mb-2">' +
                        '<span class="text-xs font-extrabold uppercase text-orange-600">' + item.brand + '</span>' +
                        '<span class="bg-orange-100 text-orange-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">' + item.badge + '</span>' +
                    '</div>' +
                    '<h3 class="text-2xl font-extrabold text-slate-900">' + item.size + ' Cylinder</h3>' +
                    '<p class="text-xs text-slate-500 mt-1">' + typeLabel + '</p>' +
                    '<div class="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-3">' +
                        '<div class="text-[11px] font-bold uppercase text-slate-400">Price</div>' +
                        '<div class="text-2xl font-extrabold text-slate-900">KES ' + price.toLocaleString() + '</div>' +
                    '</div>' +
                '</div>' +
                '<button onclick="addToCart(\'' + item.brand + '\', \'' + item.size + '\', ' + price + ')" ' +
                    'class="w-full bg-slate-900 hover:bg-orange-600 text-white font-bold py-3 rounded-xl text-sm transition">' +
                    '+ Add to Cart' +
                '</button>' +
            '</div>'
        );
    }).join('');
}

// ============================================================================
// 3. CART DRAWER (#cart-modal), GPS PIN, M-PESA STK PUSH & MANAGER SMS/WA ALERT
// ============================================================================
function toggleCart(forceOpen) {
    const modal = document.getElementById('cart-modal');
    if (!modal) return;

    const isHidden = modal.classList.contains('hidden');
    const shouldOpen = (forceOpen !== undefined && forceOpen !== null) ? forceOpen : isHidden;

    if (shouldOpen) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    } else {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function addToCart(brand, size, price) {
    const typeText = currentOrderType === 'refill' ? 'Refill' : 'New Cylinder';
    const key = brand + '-' + size + '-' + typeText;
    const existing = cart.find(function (c) { return c.key === key; });

    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({
            key: key,
            brand: brand,
            size: size,
            type: typeText,
            price: price,
            qty: 1
        });
    }

    saveCart();
    toggleCart(true);
}

function updateCartQty(key, delta) {
    const idx = cart.findIndex(function (c) { return c.key === key; });
    if (idx === -1) return;

    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart();
}

function saveCart() {
    localStorage.setItem('swiftflame_cart', JSON.stringify(cart));
    renderCart();
}

function renderCart() {
    const totalQty = cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
    const totalAmt = cart.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);

    const badge = document.getElementById('cart-badge');
    if (badge) badge.innerText = totalQty;

    const totalEl = document.getElementById('cart-total');
    if (totalEl) totalEl.innerText = 'KES ' + totalAmt.toLocaleString();

    const container = document.getElementById('cart-items');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = '<p class="text-center text-slate-400 text-sm py-8">Your gas cart is empty.</p>';
        return;
    }

    container.innerHTML = cart.map(function (item) {
        return (
            '<div class="flex justify-between items-center bg-slate-50 border border-slate-200 rounded-xl p-3">' +
                '<div>' +
                    '<div class="font-bold text-sm text-slate-900">' + item.brand + ' ' + item.size + ' (' + item.type + ')</div>' +
                    '<div class="text-xs text-slate-500">KES ' + item.price.toLocaleString() + ' each</div>' +
                '</div>' +
                '<div class="flex items-center gap-2">' +
                    '<button onclick="updateCartQty(\'' + item.key + '\', -1)" class="w-7 h-7 rounded-lg bg-slate-200 font-bold text-slate-800">-</button>' +
                    '<span class="text-sm font-extrabold w-5 text-center">' + item.qty + '</span>' +
                    '<button onclick="updateCartQty(\'' + item.key + '\', 1)" class="w-7 h-7 rounded-lg bg-slate-900 text-white font-bold">+</button>' +
                '</div>' +
            '</div>'
        );
    }).join('');
}

function getCustomerLocation() {
    const statusEl = document.getElementById('gps-status');
    const btnEl = document.getElementById('gps-btn');

    if (!navigator.geolocation) {
        if (statusEl) statusEl.innerText = 'GPS not supported on this browser.';
        return;
    }

    if (btnEl) btnEl.innerText = '⏳ Pinning GPS Coordinates...';

    navigator.geolocation.getCurrentPosition(
        function (pos) {
            const lat = pos.coords.latitude.toFixed(6);
            const lng = pos.coords.longitude.toFixed(6);
            customerGpsUrl = 'https://www.google.com/maps?q=' + lat + ',' + lng;
            if (btnEl) btnEl.innerText = '✅ Exact Gate GPS Pinned!';
            if (statusEl) statusEl.innerText = 'Pinned: ' + lat + ', ' + lng;
        },
        function () {
            if (btnEl) btnEl.innerText = '📍 Pin My Exact GPS Location';
            if (statusEl) statusEl.innerText = 'Location permission denied. Type your estate & apartment above.';
        }
    );
}

function subscribeToOrderLiveUpdates(orderId) {
    if (!orderId || typeof supabaseClient === 'undefined') return;
    if (activeOrderChannel) supabaseClient.removeChannel(activeOrderChannel);

    activeOrderChannel = supabaseClient
        .channel('live-track-' + orderId)
        .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'orders', filter: 'id=eq.' + orderId },
            async function (payload) {
                const updated = payload.new || {};
                const wasPaid = activeTrackedOrder && String(activeTrackedOrder.payment_status).toLowerCase() === 'paid';
                const nowPaid = String(updated.payment_status).toLowerCase() === 'paid';

                activeTrackedOrder = Object.assign({}, activeTrackedOrder, updated);
                updateTrackerSteps(activeTrackedOrder);

                if (!wasPaid && nowPaid) {
                    const receiptInfo = updated.mpesa_receipt_number ? ' (Receipt: ' + updated.mpesa_receipt_number + ')' : '';
                    alert('✅ M-Pesa Payment Confirmed!' + receiptInfo + '\nYour cylinder is now being dispatched.');
                }
            }
        )
        .subscribe();
}

function getOrderCommissionForStation(station) {
    const tier = String(station?.subscriptionTier || 'starter').toLowerCase();
    if (tier.includes('pro') || tier.includes('enterprise') || tier.includes('3500')) return 0;
    if (tier.includes('standard') || tier.includes('1500')) return 20;
    return 70; // Starter (Pilot) default fee per order
}

async function placeOrderAndTrack() {
    if (cart.length === 0) return alert('Please add at least one cylinder to your cart first.');

    const station = stations[activeBranchSlug] || Object.values(stations)[0];
    if (!station) return alert('No active gas shop selected. Add a branch in superadmin.html first.');

    const custName = document.getElementById('cust-name').value.trim() || (currentUser && currentUser.full_name) || 'Customer';
    const custAddress = document.getElementById('cust-address').value.trim();
    const paymentEl = document.getElementById('cust-payment');
    const paymentMethod = paymentEl ? paymentEl.value : 'M-Pesa on Delivery';
    const paymentLabel = paymentEl && paymentEl.selectedOptions[0] ? paymentEl.selectedOptions[0].text : paymentMethod;

    const phoneInputEl = document.getElementById('cust-phone');
    const custPhone = (phoneInputEl && phoneInputEl.value.trim()) ||
        (currentUser && currentUser.phone) ||
        prompt('Enter your M-Pesa Phone Number (e.g. 0712345678):') || '';

    if (!custAddress) return alert('Please enter your Estate, Apartment & House Number.');
    if (!custPhone) return alert('Please enter a phone number for M-Pesa and rider updates.');

    const isStkPush = /stk|express/i.test(paymentMethod + ' ' + paymentLabel);
    const hasRefillSwap = cart.some(function (item) { return /refill/i.test(item.type); });
    const totalAmount = cart.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
    const summary = cart.map(function (item) { return item.qty + 'x ' + item.size + ' Cylinder (' + item.brand + ' ' + item.type + ')'; }).join(', ');
    const orderId = 'SF-' + Math.floor(1000 + Math.random() * 9000);
    const mapLink = customerGpsUrl || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(custAddress + ', Nairobi'));

    const submitBtn = document.getElementById('place-order-btn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = isStkPush ? '⏳ Sending M-Pesa PIN Prompt...' : '⏳ Placing Order...';
    }

    try {
        // 1. Read & validate Caretaker / Watchman / Mama Mboga referral code
        const refInputEl = document.getElementById('checkout-ref-code');
        const referralCode = (
            (refInputEl && refInputEl.value) ||
            localStorage.getItem('swiftflame_ref_code') ||
            ''
        ).trim().toUpperCase();

        let referralBonusAmount = 0;
        let verifiedRefCode = null;

        if (referralCode && typeof supabaseClient !== 'undefined') {
            const { data: partner } = await supabaseClient
                .from('referral_partners')
                .select('code, bonus_per_order')
                .eq('code', referralCode)
                .eq('is_active', true)
                .maybeSingle();

            if (partner) {
                verifiedRefCode = partner.code;
                referralBonusAmount = Number(partner.bonus_per_order || 100);
            }
        }

        const commissionAmount = getOrderCommissionForStation(station);

        // 2. Create order with referral tracking & auto commission attached
        const created = await SwiftFlameDB.createOrder({
            id: orderId,
            tenant_id: station.id,
            customer_name: custName,
            customer_phone: custPhone,
            delivery_address: custAddress + ' (' + paymentLabel + ')',
            map_link: mapLink,
            items: cart,
            summary: summary,
            total_amount: totalAmount,
            stage: 1,
            payment_method: paymentLabel,
            payment_status: isStkPush ? 'Awaiting M-Pesa PIN' : 'Unpaid',
            empty_returned: hasRefillSwap,
            referral_code: verifiedRefCode,
            referral_bonus_amount: referralBonusAmount,
            referral_paid: false,
            commission_amount: commissionAmount,
            commission_settled: false
        });

        // Clear saved referral code after successful order
        if (verifiedRefCode) {
            localStorage.removeItem('swiftflame_ref_code');
            if (refInputEl) refInputEl.value = '';
        }

        // Alert Station Manager via automated SMS / WhatsApp Edge Function
        if (typeof supabaseClient !== 'undefined') {
            supabaseClient.functions.invoke('notify-order-event', {
                body: {
                    eventType: 'new_order',
                    orderId: orderId,
                    tenantId: station.id
                }
            }).catch(function (err) {
                console.warn('Manager SMS/WhatsApp alert skipped:', err);
            });
        }

        cart = [];
        saveCart();
        toggleCart(false);

        activeTrackedOrder = created;
        const trackInput = document.getElementById('track-input');
        if (trackInput) trackInput.value = orderId;
        updateTrackerSteps(created);
        subscribeToOrderLiveUpdates(orderId);

        const trackerSection = document.getElementById('tracker');
        if (trackerSection) trackerSection.scrollIntoView({ behavior: 'smooth' });

        if (isStkPush) {
            const { data: stkResp, error: stkErr } = await supabaseClient.functions.invoke('mpesa-stk-push', {
                body: {
                    orderId: orderId,
                    phone: custPhone,
                    amount: totalAmount,
                    accountReference: station.mpesaAccount || orderId
                }
            });

            if (stkErr || !stkResp || !stkResp.success) {
                const reason = (stkResp && stkResp.error) || (stkErr && stkErr.message) || 'STK Push unavailable';
                alert(
                    '📲 Order #' + orderId + ' Placed!\n\n' +
                    '⚠️ M-Pesa Express prompt could not be sent (' + reason + ').\n' +
                    'You can still pay KES ' + totalAmount.toLocaleString() + ' manually via ' +
                    station.mpesaType + ': ' + station.mpesaAccount + ' (' + station.accountName + ').'
                );
            } else {
                alert(
                    '📲 Check your phone (' + custPhone + ')!\n\n' +
                    'Enter your M-Pesa PIN to pay KES ' + totalAmount.toLocaleString() + ' for Order #' + orderId + '.\n' +
                    'Your live tracker below will flip to PAID automatically once confirmed.'
                );
            }
        } else {
            alert(
                '✅ Order #' + orderId + ' Confirmed with ' + station.name + '!\n\n' +
                'Pay KES ' + totalAmount.toLocaleString() + ' on delivery to ' +
                station.accountName + ' (' + station.mpesaType + ': ' + station.mpesaAccount + ').'
            );
        }
    } catch (err) {
        alert('❌ Failed to place order: ' + err.message);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = '🚀 Place Order & Track Live';
        }
    }
}

function checkoutWhatsApp() {
    if (cart.length === 0) return alert('Your cart is empty.');
    const station = stations[activeBranchSlug] || Object.values(stations)[0];
    const waNumber = station ? station.whatsapp : '254700123456';
    const custName = document.getElementById('cust-name').value.trim() || 'Customer';
    const custAddress = document.getElementById('cust-address').value.trim() || 'Nairobi';
    const totalAmount = cart.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
    const summary = cart.map(function (item) { return item.qty + 'x ' + item.brand + ' ' + item.size + ' (' + item.type + ')'; }).join('\n');

    const refCode = (
        (document.getElementById('checkout-ref-code') && document.getElementById('checkout-ref-code').value) ||
        localStorage.getItem('swiftflame_ref_code') ||
        ''
    ).trim().toUpperCase();
    const refLine = refCode ? ('Referral Code: ' + refCode + '\n') : '';

    const msg = encodeURIComponent(
        '🔥 *NEW GAS ORDER*\n' +
        'Branch: ' + (station ? station.name : 'SwiftFlame') + '\n' +
        'Customer: ' + custName + '\n' +
        'Location: ' + custAddress + '\n' +
        refLine + '\n' +
        summary + '\n\n' +
        'Total: KES ' + totalAmount.toLocaleString()
    );
    window.open('https://wa.me/' + waNumber + '?text=' + msg, '_blank');
}

// ============================================================================
// 4. LIVE 4-STEP ORDER TRACKER (#step-1 .. #step-4) — ORDER ID OR PHONE LOOKUP
// ============================================================================
async function lookupOrder() {
    const input = document.getElementById('track-input');
    const rawQuery = input ? input.value.trim() : '';
    if (!rawQuery) return alert('Enter an Order ID (e.g. SF-8492) or your Phone Number to track.');

    const cleanId = rawQuery.toUpperCase().replace('#', '');
    const digitsOnly = rawQuery.replace(/\D/g, '');
    const phoneSuffix = digitsOnly.length >= 9 ? digitsOnly.slice(-9) : '';

    let query = supabaseClient
        .from('orders')
        .select('*, tenants(name), profiles(full_name, phone, plate_number, bike_plate)')
        .order('created_at', { ascending: false })
        .limit(1);

    if (cleanId.startsWith('SF-') || !phoneSuffix) {
        query = query.eq('id', cleanId);
    } else {
        query = query.ilike('customer_phone', '%' + phoneSuffix);
    }

    const { data, error } = await query.maybeSingle();

    if (error || !data) {
        return alert('No order found matching "' + rawQuery + '". Check your Order ID or phone number.');
    }

    activeTrackedOrder = data;
    updateTrackerSteps(data);
    subscribeToOrderLiveUpdates(data.id);
}

function getEffectiveStage(order) {
    const status = String(order.status || '').toLowerCase();
    if (status === 'delivered' || status === 'completed' || status === 'stage_4') return 4;
    if (status === 'out_for_delivery' || status === 'in_transit' || status === 'dispatched' || status === 'stage_3') return 3;
    if (status === 'preparing' || status === 'confirmed' || status === 'stage_2') return 2;
    return Number(order.stage) || 1;
}

function updateTrackerSteps(order) {
    const stage = getEffectiveStage(order);
    const isPaid = String(order.payment_status || '').toLowerCase() === 'paid';
    const receiptTag = (isPaid && order.mpesa_receipt_number) ? ' (' + order.mpesa_receipt_number + ')' : '';

    const titleEl = document.getElementById('track-order-title');
    const detailsEl = document.getElementById('track-order-details');
    const riderEl = document.getElementById('station-rider-info');
    const etaEl = document.getElementById('eta-display');

    if (titleEl) {
        titleEl.innerHTML =
            'Order #' + order.id + ' • ' +
            '<span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-extrabold ' +
            (isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800') + '">' +
            (isPaid ? '✅ PAID' + receiptTag : (order.payment_status || 'Unpaid')) +
            '</span>';
    }
    if (detailsEl) detailsEl.innerText = order.summary + ' • Destination: ' + order.delivery_address;
    if (riderEl) {
        const riderName = (order.profiles && order.profiles.full_name) || order.rider_name;
        const riderPlate = (order.profiles && (order.profiles.bike_plate || order.profiles.plate_number)) || 'Dispatch Bike';
        const riderPhone = (order.profiles && order.profiles.phone) ? ' • 📞 ' + order.profiles.phone : '';
        riderEl.innerText = riderName
            ? riderName + ' • ' + riderPlate + riderPhone + ' ⭐ 4.9'
            : 'Assigning nearest verified rider...';
    }
    if (etaEl) {
        const etas = ['⏱️ ETA: 25 mins', '⏱️ ETA: 18 mins', '⏱️ ETA: 8 mins', '✅ Delivered'];
        etaEl.innerText = etas[stage - 1] || '⏱️ ETA: 15 mins';
    }

    for (let i = 1; i <= 4; i++) {
        const stepEl = document.getElementById('step-' + i);
        if (!stepEl) continue;

        if (i < stage) {
            stepEl.className = 'border-2 border-green-500 bg-green-50 rounded-xl p-4 text-center transition';
        } else if (i === stage) {
            stepEl.className = 'border-2 border-orange-500 bg-orange-50 rounded-xl p-4 text-center transition';
        } else {
            stepEl.className = 'border-2 border-slate-200 bg-slate-50 opacity-50 rounded-xl p-4 text-center transition';
        }
    }
}

async function advanceStage() {
    if (!activeTrackedOrder) return alert('Track or place an order first.');
    const next = Math.min(4, getEffectiveStage(activeTrackedOrder) + 1);
    const statusMap = { 1: 'pending', 2: 'preparing', 3: 'out_for_delivery', 4: 'delivered' };
    await SwiftFlameDB.updateOrder(activeTrackedOrder.id, { stage: next, status: statusMap[next] });
    await lookupOrder();
}

function resetTracker() {
    activeTrackedOrder = null;
    if (activeOrderChannel) supabaseClient.removeChannel(activeOrderChannel);
    const input = document.getElementById('track-input');
    if (input) input.value = '';
    updateTrackerSteps({
        id: 'SF-8492',
        payment_status: 'Demo Active',
        summary: '1x 13kg Cylinder (TotalEnergies)',
        delivery_address: 'Kilimani, Argwings Kodhek Rd',
        stage: 3
    });
}

// ============================================================================
// 5. SIGN IN / SIGN UP MODAL (#auth-modal) — SUPABASE AUTH JWT SESSIONS
// ============================================================================
function phoneToAuthEmail(rawPhone) {
    let digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 10) {
        digits = '254' + digits.slice(1);
    }
    return digits + '@swiftflame.local';
}

function openAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closeAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function switchAuthTab(tab) {
    const signInForm = document.getElementById('signin-form');
    const signUpForm = document.getElementById('signup-form');
    const tabSignIn = document.getElementById('tab-signin');
    const tabSignUp = document.getElementById('tab-signup');

    const isSignIn = tab === 'signin';
    if (signInForm) signInForm.classList.toggle('hidden', !isSignIn);
    if (signUpForm) signUpForm.classList.toggle('hidden', isSignIn);

    if (tabSignIn && tabSignUp) {
        if (isSignIn) {
            tabSignIn.className = 'flex-1 py-2 rounded-lg text-sm font-bold bg-white shadow-sm text-slate-900 transition';
            tabSignUp.className = 'flex-1 py-2 rounded-lg text-sm font-bold text-slate-500 hover:text-slate-900 transition';
        } else {
            tabSignUp.className = 'flex-1 py-2 rounded-lg text-sm font-bold bg-white shadow-sm text-slate-900 transition';
            tabSignIn.className = 'flex-1 py-2 rounded-lg text-sm font-bold text-slate-500 hover:text-slate-900 transition';
        }
    }
}

function toggleBranchField() {
    const role = document.getElementById('reg-role') ? document.getElementById('reg-role').value : 'customer';
    const branchWrapper = document.getElementById('reg-branch-wrap') || document.getElementById('reg-branch-wrapper') || document.getElementById('branch-field');
    if (branchWrapper) {
        branchWrapper.classList.toggle('hidden', role === 'customer');
    }
}

function updateAuthUI() {
    const authBtn = document.getElementById('auth-nav-btn');
    if (currentUser && authBtn) {
        authBtn.innerText = '👤 ' + (currentUser.full_name || currentUser.name || 'Account') + ' (Sign Out)';
        authBtn.onclick = logoutUser;
    }
}

async function handleSignIn(e) {
    e.preventDefault();
    const identifier = document.getElementById('login-identifier').value.trim();
    const password = document.getElementById('login-password').value.trim();

    if (!identifier || !password) return alert('Enter your phone number and password.');

    try {
        const authEmail = phoneToAuthEmail(identifier);

        // 1. Verify credentials with Supabase Auth (issues signed JWT session)
        const { data: authData, error: authErr } = await supabaseClient.auth.signInWithPassword({
            email: authEmail,
            password: password
        });

        if (authErr || !authData.user) {
            return alert(
                'Auth Error: ' + (authErr?.message || 'No user returned') +
                '\nEmail tried: ' + authEmail
            );
        }

        // 2. Fetch the verified profile linked to that JWT
        const { data: user, error: profErr } = await supabaseClient
            .from('profiles')
            .select('*, tenants(name, is_active)')
            .eq('auth_user_id', authData.user.id)
            .single();

        if (profErr || !user) {
            await supabaseClient.auth.signOut();
            return alert('⛔ Account profile not found.');
        }

        if (user.role !== 'customer' && user.is_approved === false) {
            await supabaseClient.auth.signOut();
            return alert('⏳ Your account is still pending approval.');
        }

        if (user.tenants && user.tenants.is_active === false) {
            await supabaseClient.auth.signOut();
            return alert('⏸️ Subscription Suspended: ' + user.tenants.name + ' is currently inactive.');
        }

        currentUser = user;
        localStorage.setItem('swiftflame_current_user', JSON.stringify(user));

        const role = String(user.role || '').toLowerCase();
        if (role === 'superadmin' || role === 'super_admin') {
            window.location.href = 'superadmin.html';
        } else if (role === 'manager' || role === 'admin') {
            window.location.href = 'admin.html';
        } else if (role === 'rider') {
            window.location.href = 'rider.html';
        } else {
            closeAuthModal();
            updateAuthUI();
            alert('Welcome back, ' + (user.full_name || 'Customer') + '!');
        }
    } catch (err) {
        alert('Sign-in failed: ' + err.message);
    }
}

async function handleSignUp(e) {
    e.preventDefault();
    const role = document.getElementById('reg-role')?.value || 'customer';
    const fullName = document.getElementById('reg-name')?.value.trim() || '';
    const phone = document.getElementById('reg-phone')?.value.trim() || '';
    const password = document.getElementById('reg-password')?.value.trim() || '';
    const plateNumber = document.getElementById('reg-plate')?.value.trim() || null;
    const branchSlug = document.getElementById('reg-branch')?.value || activeBranchSlug;

    if (!fullName || !phone || !password) return alert('Please fill in all fields.');
    if (password.length < 6) return alert('Password must be at least 6 characters.');

    try {
        const authEmail = phoneToAuthEmail(phone);

        // 1. Create Supabase Auth account (bcrypt hashed server-side)
        const { data: authData, error: authErr } = await supabaseClient.auth.signUp({
            email: authEmail,
            password: password
        });

        if (authErr || !authData.user) {
            return alert('Sign-up failed: ' + (authErr?.message || 'Could not create account'));
        }

        // 2. Insert linked profile row (no plaintext password_hash needed)
        const tenantId = (role !== 'customer' && stations[branchSlug]) ? stations[branchSlug].id : null;
        const { data: newUser, error: profErr } = await supabaseClient
            .from('profiles')
            .insert([{
                auth_user_id: authData.user.id,
                tenant_id: tenantId,
                full_name: fullName,
                phone: phone,
                role: role,
                plate_number: plateNumber,
                is_approved: role === 'customer'
            }])
            .select()
            .single();

        if (profErr) throw profErr;

        if (role !== 'customer') {
            await supabaseClient.auth.signOut();
            closeAuthModal();
            alert('✅ Registration submitted! Ask your Station Manager / Super Admin to approve your account.');
        } else {
            currentUser = newUser;
            localStorage.setItem('swiftflame_current_user', JSON.stringify(newUser));
            closeAuthModal();
            updateAuthUI();
            alert('✅ Account created! Welcome, ' + fullName + '.');
        }
    } catch (err) {
        alert('Sign-up failed: ' + err.message);
    }
}

const VAPID_PUBLIC_KEY = "BHrIL5BZi7itm8yO5UVE-N_DNg2To1rOMO6b35foSR51WGZeuNgcn-T3OXPQ45xjr5wxRWkvt5lQiRuVgm3HPy8";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

async function enablePushAlerts(user = {}) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    alert("Push notifications are not supported on this browser.");
    return;
  }

  try {
    const phone =
      user.phone ||
      document.getElementById('cust-phone')?.value.trim() ||
      prompt("Enter your phone number to receive live order alerts (e.g. 0712345678):");

    if (!phone) return;

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      alert("Please allow notifications to receive live order alerts.");
      return;
    }

    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });

    const json = sub.toJSON();
    const { error } = await supabaseClient.from("push_subscriptions").upsert(
      {
        profile_id: user.id || null,
        phone: phone,
        role: user.role || "customer",
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      console.error("Failed to save push subscription:", error);
      alert("Could not save push subscription: " + error.message);
      return;
    }

    const bellBtn = document.getElementById('push-bell-btn');
    if (bellBtn) {
      bellBtn.classList.remove('bg-slate-100', 'text-slate-700');
      bellBtn.classList.add('ring-2', 'ring-emerald-500', 'bg-emerald-50', 'text-emerald-700');
    }

    alert("Push alerts enabled!");
  } catch (err) {
    console.error("Push subscription error:", err);
    alert("Push setup failed: " + (err.message || err));
  }
}

async function logoutUser() {
    await supabaseClient.auth.signOut();
    localStorage.removeItem('swiftflame_current_user');
    currentUser = null;
    window.location.reload();
}

document.addEventListener('DOMContentLoaded', initStorefront);