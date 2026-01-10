async function loadOrders() {
    const user = await checkAuth();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    // Prevent admins from accessing customer orders page
    if (user.role === 'admin') {
        await showWarning('Administrators should use the Admin Dashboard to view orders');
        window.location.href = 'admin/index.html';
        return;
    }

    try {
        document.getElementById('loading').style.display = 'block';
        const response = await fetchAPI('/orders');
        const orders = await response.json();

        document.getElementById('loading').style.display = 'none';

        if (orders.length === 0) {
            document.getElementById('no-orders').style.display = 'block';
            return;
        }

        const container = document.getElementById('orders-list');
        container.innerHTML = orders.sort((a, b) => b.createdAt - a.createdAt).map(order => `
            <div class="order-card">
                <div class="order-header">
                    <div>
                        <p class="order-id">Order #${order.id.substring(0, 8)}</p>
                        <p style="color: var(--gray); font-size: 14px;">${formatDate(order.createdAt)}</p>
                    </div>
                    <span class="order-status ${order.status}">${order.status}</span>
                </div>
                <div class="order-items">
                    ${order.items.map(item => `
                        <div class="order-item">
                            <div class="order-item-title">${item.bookTitle}</div>
                            <div class="order-item-details">
                                by ${item.bookAuthor} • Qty: ${item.quantity} • ${formatPrice(item.price)}
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div class="order-info-group">
                    <div class="order-info-block">
                        <h4>Billing Address</h4>
                        <p>${order.billingAddress || order.shippingAddress}</p>
                        <p>Phone: ${order.phone}</p>
                    </div>
                    <div class="order-info-block">
                        <h4>Shipping Address</h4>
                        <p>${order.shippingAddress}</p>
                        <p><strong>Receiver:</strong> ${order.receiverName || 'Same as buyer'}</p>
                        <p>Phone: ${order.receiverPhone || order.phone}</p>
                    </div>
                </div>
                <div class="order-footer">
                    <span style="font-weight: 600;">Total:</span>
                    <span class="order-total">${formatPrice(order.totalAmount)}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Failed to load orders:', error);
        document.getElementById('loading').innerHTML = 'Failed to load orders';
    }
}

document.addEventListener('DOMContentLoaded', loadOrders);
