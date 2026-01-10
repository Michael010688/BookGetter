let cart = null;

async function loadCart() {
    const user = await checkAuth();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    // Prevent admins from accessing cart
    if (user.role === 'admin') {
        await showWarning('Administrators cannot access the shopping cart');
        window.location.href = 'admin/index.html';
        return;
    }

    try {
        const response = await fetchAPI('/cart');
        cart = await response.json();
        displayCart();
    } catch (error) {
        console.error('Failed to load cart:', error);
        showEmptyCart();
    }
}

function displayCart() {
    if (!cart || cart.items.length === 0) {
        showEmptyCart();
        return;
    }

    document.getElementById('cart-empty').style.display = 'none';
    document.getElementById('cart-content').style.display = 'grid';

    const container = document.getElementById('cart-items');
    container.innerHTML = cart.items.map(item => {
        const stockInfo = item.availableStock !== undefined ?
            `<p class="cart-item-stock">${item.availableStock} available in stock</p>` : '';
        const atStockLimit = item.availableStock !== undefined && item.quantity >= item.availableStock;
        const stockWarning = atStockLimit ?
            `<p class="cart-stock-warning">Maximum quantity reached</p>` : '';

        return `
            <div class="cart-item">
                <img src="${item.imageUrl}" alt="${item.bookTitle}" class="cart-item-image">
                <div class="cart-item-info">
                    <h3 class="cart-item-title">${item.bookTitle}</h3>
                    <p class="cart-item-author">by ${item.bookAuthor}</p>
                    <p class="cart-item-price">${formatPrice(item.price)}</p>
                    ${stockInfo}
                    ${stockWarning}
                    <div class="cart-item-controls">
                        <div class="quantity-control">
                            <button class="quantity-btn" onclick="updateQuantity('${item.bookId}', ${item.quantity - 1})">-</button>
                            <span class="quantity-value">${item.quantity}</span>
                            <button class="quantity-btn" onclick="updateQuantity('${item.bookId}', ${item.quantity + 1})" ${atStockLimit ? 'disabled' : ''}>+</button>
                        </div>
                        <button class="remove-btn" onclick="removeItem('${item.bookId}')">Remove</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    updateSummary();
}

function showEmptyCart() {
    document.getElementById('cart-empty').style.display = 'block';
    document.getElementById('cart-content').style.display = 'none';
}

function updateSummary() {
    const total = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('cart-subtotal').textContent = formatPrice(total);
    document.getElementById('cart-total').textContent = formatPrice(total);
}

async function updateQuantity(bookId, quantity) {
    // Only confirm manual updates or significant changes? User said "all buttons".
    // If quantity is increasing or decreasing via button click.
    // However, the function might be called programmatically.
    // The buttons calling this are in displayCart: onclick="updateQuantity(...)"
    // Let's add it here.

    // Check if this is a recursive call or not? No, straightforward.
    // But wait, "updateQuantity" is called for + and -.
    const confirmed = await showConfirm(`Are you sure you want to update the quantity to ${quantity}?`);
    if (!confirmed) return;

    if (quantity < 1) {
        await showWarning('Quantity must be at least 1. Use Remove button to delete item.');
        return;
    }

    try {
        const response = await fetchAPI('/cart', {
            method: 'PUT',
            body: JSON.stringify({ bookId, quantity })
        });

        const data = await response.json();
        if (data.success) {
            cart = data.cart;
            displayCart();
            updateCartBadge();
        } else if (data.message) {
            await showError(data.message);
        }
    } catch (error) {
        await showError('Failed to update quantity: ' + error.message);
    }
}

async function removeItem(bookId) {
    const confirmed = await showConfirm('Are you sure you want to remove this item from your cart?');
    if (!confirmed) return;

    try {
        const response = await fetchAPI('/cart', {
            method: 'PUT',
            body: JSON.stringify({ bookId, quantity: 0 })
        });

        const data = await response.json();
        if (data.success) {
            cart = data.cart;
            displayCart();
            updateCartBadge();
            await showSuccess('Item removed from cart');
        } else if (data.message) {
            await showError(data.message);
        }
    } catch (error) {
        await showError('Failed to remove item: ' + error.message);
    }
}

async function clearCart() {
    const confirmed = await showConfirm('Are you sure you want to clear your cart?');
    if (!confirmed) return;

    try {
        await fetchAPI('/cart', { method: 'DELETE' });
        cart = { items: [] };
        showEmptyCart();
        updateCartBadge();
        await showSuccess('Cart cleared successfully');
    } catch (error) {
        await showError('Failed to clear cart: ' + error.message);
    }
}

async function useProfileInfo() {
    const confirmed = await showConfirm('Are you sure you want to replace the current address with your profile information?');
    if (!confirmed) return;

    try {
        const response = await fetchAPI('/user');
        const profile = await response.json();

        if (profile.billingAddress) {
            document.getElementById('billing-address').value = profile.billingAddress;
        }
        if (profile.shippingAddress) {
            document.getElementById('shipping-address').value = profile.shippingAddress;
        }
        if (profile.phone) {
            document.getElementById('buyer-phone').value = profile.phone;
        }

        if (profile.billingAddress || profile.shippingAddress || profile.phone) {
            await showSuccess('Profile information loaded successfully');
        } else {
            await showInfo('No address or phone number found in profile. Please update your profile first.');
        }
    } catch (error) {
        await showError('Failed to load profile information: ' + error.message);
    }
}

async function checkout() {
    const confirmed = await showConfirm('Are you sure you want to place this order?');
    if (!confirmed) return;

    const billingAddress = document.getElementById('billing-address').value;
    const buyerPhone = document.getElementById('buyer-phone').value;

    // Determine shipping address
    const useBillingForShipping = document.getElementById('use-billing-for-shipping').checked;
    const shippingAddress = useBillingForShipping ? billingAddress : document.getElementById('shipping-address').value;

    // Determine receiver info
    const sameAsBuyer = document.getElementById('same-as-buyer').checked;
    const receiverName = sameAsBuyer ? null : document.getElementById('receiver-name').value;
    const receiverPhone = sameAsBuyer ? buyerPhone : document.getElementById('receiver-phone').value;

    if (!billingAddress || !buyerPhone) {
        await showWarning('Please fill in billing address and buyer phone number');
        return;
    }

    if (!useBillingForShipping && !shippingAddress) {
        await showWarning('Please fill in shipping address');
        return;
    }

    if (!sameAsBuyer && (!receiverName || !receiverPhone)) {
        await showWarning('Please fill in receiver name and phone');
        return;
    }

    try {
        const response = await fetchAPI('/orders', {
            method: 'POST',
            body: JSON.stringify({
                shippingAddress: shippingAddress,
                billingAddress: billingAddress,
                phone: buyerPhone,
                receiverName: receiverName,
                receiverPhone: receiverPhone
            })
        });

        const data = await response.json();

        if (data.success) {
            await showSuccess('Order placed successfully!');
            window.location.href = 'orders.html';
        } else if (data.message) {
            await showError(data.message);
        }
    } catch (error) {
        await showError('Failed to place order: ' + error.message);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadCart();

    document.getElementById('checkout-btn')?.addEventListener('click', checkout);
    document.getElementById('clear-cart-btn')?.addEventListener('click', clearCart);
    document.getElementById('use-profile-btn')?.addEventListener('click', useProfileInfo);

    // Checkbox toggle handlers
    document.getElementById('use-billing-for-shipping')?.addEventListener('change', (e) => {
        const shippingFields = document.getElementById('shipping-fields');
        if (shippingFields) {
            shippingFields.style.display = e.target.checked ? 'none' : 'block';
        }
    });

    document.getElementById('same-as-buyer')?.addEventListener('change', (e) => {
        const receiverFields = document.getElementById('receiver-fields');
        if (receiverFields) {
            receiverFields.style.display = e.target.checked ? 'none' : 'block';
        }
    });
});
