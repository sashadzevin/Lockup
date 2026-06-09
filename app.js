/**
 * ==========================================================================
 * Notre Dame Student Dashboard - Core JavaScript Controller
 * ==========================================================================
 */

document.addEventListener("DOMContentLoaded", () => {
    // --- APP STATE INITIALIZATION ---
    let points = parseInt(localStorage.getItem("nd_student_points")) || 50;
    let purchasedRewards = JSON.parse(localStorage.getItem("nd_purchased_rewards")) || [];

    // Timer configuration
    let timerInterval = null;
    let timeRemaining = 900; // 15 mins in seconds
    let isTimerActive = false;

    // --- DOM ELEMENT SELECTORS ---
    // Dashboard displays
    const pointsDisplay = document.getElementById("points-display");
    const ledgerPointsDisplay = document.getElementById("ledger-points-display");

    // Modal triggers & close buttons
    const btnStartTimer = document.getElementById("btn-start-timer");
    const btnOpenStore = document.getElementById("btn-open-store");
    const btnCloseStore = document.getElementById("btn-close-store");
    const btnForfeit = document.getElementById("btn-forfeit");

    // Modals
    const timerModal = document.getElementById("timer-modal");
    const storeModal = document.getElementById("store-modal");
    const timerCountdown = document.getElementById("timer-countdown");

    // Store & Ledger Elements
    const btnRedeemList = document.querySelectorAll(".btn-redeem");
    const pendingOrdersSection = document.getElementById("pending-orders-section");
    const pendingOrdersList = document.getElementById("pending-orders-list");

    // Custom Alert
    const customAlert = document.getElementById("custom-alert");
    const alertTitle = document.getElementById("alert-title");
    const alertMessage = document.getElementById("alert-message");
    const btnAlertAck = document.getElementById("btn-alert-ack");

    // Developer speedup toggle
    const devTimerSpeedup = document.getElementById("dev-timer-speedup");

    // --- UI RENDER FUNCTIONS ---
    
    // Updates dashboard and store point displays
    function updatePointsDisplay() {
        pointsDisplay.textContent = points;
        ledgerPointsDisplay.textContent = `${points} Academic Points`;
        
        // Enable/disable store redemption buttons based on points
        btnRedeemList.forEach(button => {
            const cost = parseInt(button.getAttribute("data-cost"));
            if (points >= cost) {
                button.disabled = false;
            } else {
                button.disabled = true;
            }
        });
    }

    // Formats seconds into MM:SS format
    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    // Persist data in browser storage
    function persistData() {
        localStorage.setItem("nd_student_points", points);
        localStorage.setItem("nd_purchased_rewards", JSON.stringify(purchasedRewards));
    }

    // Shows standard status update alerts
    function showLedgerAlert(message) {
        alertTitle.textContent = "Ledger Status Update";
        alertMessage.textContent = message;
        customAlert.classList.remove("hidden");
    }

    // Renders the ledger items in progress
    function renderPurchasedRewards() {
        if (purchasedRewards.length === 0) {
            pendingOrdersSection.classList.add("hidden");
            return;
        }

        pendingOrdersSection.classList.remove("hidden");
        pendingOrdersList.innerHTML = "";

        purchasedRewards.forEach(order => {
            const orderEl = document.createElement("div");
            orderEl.className = "pending-order-item";
            
            // Resolve icon SVG based on type
            let iconSvg = '';
            if (order.icon === 'box') {
                iconSvg = `<svg class="icon icon-gold icon-medium" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
                    <line x1="12" y1="22.08" x2="12" y2="12"/>
                </svg>`;
            } else {
                iconSvg = `<svg class="icon icon-gold icon-medium" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    <path d="M9 11l2 2 4-4"/>
                </svg>`;
            }

            orderEl.innerHTML = `
                <div class="pending-order-info">
                    ${iconSvg}
                    <div class="pending-order-text">
                        <span class="pending-order-title">${order.title}</span>
                        <span class="pending-order-time">Submitted: ${order.timestamp}</span>
                    </div>
                </div>
                <div class="pending-order-status">
                    <span class="status-dot"></span>
                    <span>In Progress</span>
                </div>
            `;
            pendingOrdersList.appendChild(orderEl);
        });
    }

    // --- TIMING & FOCUS SYSTEM ---

    function startStudySession() {
        // Clear any orphaned interval
        if (timerInterval) clearInterval(timerInterval);

        // Speed-up configuration for developer validation
        const duration = devTimerSpeedup.checked ? 15 : 900;
        timeRemaining = duration;

        isTimerActive = true;
        timerCountdown.textContent = formatTime(timeRemaining);
        timerModal.classList.remove("hidden");

        timerInterval = setInterval(() => {
            timeRemaining--;
            timerCountdown.textContent = formatTime(timeRemaining);

            if (timeRemaining <= 0) {
                completeStudySession();
            }
        }, 1000);
    }

    function completeStudySession() {
        clearInterval(timerInterval);
        isTimerActive = false;
        timerModal.classList.add("hidden");

        // Reward 5 points on completion
        points += 5;
        persistData();
        updatePointsDisplay();

        showLedgerAlert("Congratulations! You completed the 15-minute study session and earned 5 Academic Points.");
    }

    function forfeitStudySession(triggeredByTabSwitch = false) {
        if (!isTimerActive) return;
        
        clearInterval(timerInterval);
        isTimerActive = false;
        timerModal.classList.add("hidden");

        if (triggeredByTabSwitch) {
            showLedgerAlert("Notre Dame Integrity violation detected. Because you switched apps or left the page, your progress and rewards for this session have been forfeited.");
        } else {
            showLedgerAlert("Study session forfeited. No reward points were allocated.");
        }
    }

    // Focus Lockout - Tab Visibility and Blur Events
    // Triggers a forfeit if visibility changes (minimized, user switched tabs)
    document.addEventListener("visibilitychange", () => {
        if (document.hidden && isTimerActive) {
            forfeitStudySession(true);
        }
    });

    // Triggers a forfeit if the browser window loses focus
    window.addEventListener("blur", () => {
        if (isTimerActive) {
            forfeitStudySession(true);
        }
    });

    // --- REWARDS REDEMPTION ---

    function redeemReward(name, cost, iconType) {
        if (points >= cost) {
            points -= cost;

            // Generate timestamp matching iOS app formatting "h:mm a"
            const date = new Date();
            let hours = date.getHours();
            const minutes = date.getMinutes();
            const ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12;
            hours = hours ? hours : 12; // 0 should be 12
            const minutesStr = minutes < 10 ? '0' + minutes : minutes;
            const timestamp = `${hours}:${minutesStr} ${ampm}`;

            // Add order to top of list
            const newOrder = {
                id: Math.random().toString(36).substring(2, 9),
                title: name,
                icon: iconType,
                timestamp: timestamp
            };
            purchasedRewards.unshift(newOrder);

            persistData();
            updatePointsDisplay();
            renderPurchasedRewards();

            showLedgerAlert(`Successfully requested: ${name}.`);
        } else {
            showLedgerAlert("Insufficient student points balance.");
        }
    }

    // --- EVENT LISTENERS ---

    // Dashboard Buttons
    btnStartTimer.addEventListener("click", () => {
        startStudySession();
    });

    btnOpenStore.addEventListener("click", () => {
        storeModal.classList.remove("hidden");
    });

    // Modal dismiss controls
    btnCloseStore.addEventListener("click", () => {
        storeModal.classList.add("hidden");
    });

    btnForfeit.addEventListener("click", () => {
        forfeitStudySession(false);
    });

    // Store vouchers hooks
    btnRedeemList.forEach(button => {
        button.addEventListener("click", (e) => {
            const name = e.currentTarget.getAttribute("data-name");
            const cost = parseInt(e.currentTarget.getAttribute("data-cost"));
            const iconType = e.currentTarget.getAttribute("data-icon");
            redeemReward(name, cost, iconType);
        });
    });

    // Alert Dismissal
    btnAlertAck.addEventListener("click", () => {
        customAlert.classList.add("hidden");
    });

    // Click outside Alert overlay to close
    customAlert.addEventListener("click", (e) => {
        if (e.target === customAlert) {
            customAlert.classList.add("hidden");
        }
    });

    // --- BOOTSTRAPPING DISPLAY ---
    updatePointsDisplay();
    renderPurchasedRewards();
});
