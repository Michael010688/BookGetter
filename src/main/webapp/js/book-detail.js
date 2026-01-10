let currentBook = null;
let currentUser = null;

async function loadBookDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get('id');

    if (!bookId) {
        showNotFound();
        return;
    }

    try {
        currentUser = await checkAuth();
        const response = await fetchAPI('/books?id=' + bookId);

        if (!response.ok) {
            showNotFound();
            return;
        }

        currentBook = await response.json();

        if (!currentBook || !currentBook.id) {
            showNotFound();
            return;
        }

        displayBookDetail();
    } catch (error) {
        console.error('Failed to load book:', error);
        showNotFound();
    }
}

function displayBookDetail() {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('book-not-found').style.display = 'none';
    document.getElementById('book-detail-content').style.display = 'grid';

    // Update breadcrumb
    document.getElementById('breadcrumb-title').textContent = currentBook.title;
    document.title = currentBook.title + ' - BookGetter';

    // Update book details
    document.getElementById('book-image').src = currentBook.imageUrl || '';
    document.getElementById('book-image').alt = currentBook.title;
    document.getElementById('book-title').textContent = currentBook.title;
    document.getElementById('book-author').textContent = 'by ' + currentBook.author;
    document.getElementById('book-category').textContent = currentBook.category;
    document.getElementById('book-isbn').textContent = currentBook.isbn ? 'ISBN: ' + currentBook.isbn : '';
    document.getElementById('book-price').textContent = formatPrice(currentBook.price);
    document.getElementById('book-description').textContent = currentBook.description || 'No description available.';

    // Stock status
    const stockBadge = document.getElementById('book-stock');
    if (currentBook.stock > 0) {
        stockBadge.textContent = currentBook.stock + ' in stock';
        stockBadge.className = 'stock-badge stock-available';
    } else {
        stockBadge.textContent = 'Out of stock';
        stockBadge.className = 'stock-badge stock-unavailable';
    }

    // Show customer actions only for non-admin users
    const isAdmin = currentUser && currentUser.role === 'admin';
    const customerActions = document.getElementById('customer-actions');

    if (!isAdmin) {
        customerActions.style.display = 'flex';

        // Disable add to cart if out of stock
        const addToCartBtn = document.getElementById('add-to-cart-btn');
        if (currentBook.stock === 0) {
            addToCartBtn.disabled = true;
            addToCartBtn.textContent = 'Out of Stock';
        }

        // Set max quantity based on stock
        const quantityInput = document.getElementById('quantity');
        quantityInput.max = currentBook.stock;
    }
}

function showNotFound() {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('book-detail-content').style.display = 'none';
    document.getElementById('book-not-found').style.display = 'block';
}

async function addToCart() {
    if (!currentUser) {
        await showWarning('Please login to add items to cart');
        window.location.href = 'login.html';
        return;
    }

    const quantity = parseInt(document.getElementById('quantity').value) || 1;

    const confirmed = await showConfirm(`Are you sure you want to add ${quantity} item(s) to the cart?`);
    if (!confirmed) return;

    if (quantity < 1 || quantity > currentBook.stock) {
        await showWarning('Please enter a valid quantity (1-' + currentBook.stock + ')');
        return;
    }

    try {
        const response = await fetchAPI('/cart', {
            method: 'POST',
            body: JSON.stringify({ bookId: currentBook.id, quantity: quantity })
        });

        const data = await response.json();

        if (data.success) {
            updateCartBadge();
            await showSuccess('Added ' + quantity + ' item(s) to cart!');
        } else if (data.message) {
            await showError(data.message);
        }
    } catch (error) {
        await showError('Failed to add to cart: ' + error.message);
    }
}

function updateQuantity(delta) {
    const quantityInput = document.getElementById('quantity');
    let newValue = parseInt(quantityInput.value) + delta;

    if (newValue < 1) newValue = 1;
    if (newValue > currentBook.stock) newValue = currentBook.stock;

    quantityInput.value = newValue;
}

document.addEventListener('DOMContentLoaded', () => {
    loadBookDetail();

    document.getElementById('add-to-cart-btn')?.addEventListener('click', addToCart);
    document.getElementById('decrease-qty')?.addEventListener('click', () => updateQuantity(-1));
    document.getElementById('increase-qty')?.addEventListener('click', () => updateQuantity(1));

    document.getElementById('quantity')?.addEventListener('change', (e) => {
        let value = parseInt(e.target.value);
        if (isNaN(value) || value < 1) value = 1;
        if (currentBook && value > currentBook.stock) value = currentBook.stock;
        e.target.value = value;
    });
});
