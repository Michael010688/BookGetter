async function loadProfile() {
    const user = await checkAuth();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const response = await fetchAPI('/user');
        const userData = await response.json();

        document.getElementById('username').value = userData.username;
        document.getElementById('role').value = userData.role;
        document.getElementById('email').value = userData.email || '';
        document.getElementById('phone').value = userData.phone || '';
        document.getElementById('billing-address').value = userData.billingAddress || '';
        document.getElementById('shipping-address').value = userData.shippingAddress || '';
    } catch (error) {
        console.error('Failed to load profile:', error);
    }
}

document.getElementById('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const confirmed = await showConfirm('Are you sure you want to update your profile?');
    if (!confirmed) return;

    hideDisplayError('error-message');
    hideDisplayError('success-message');

    const email = document.getElementById('email').value;
    const phone = document.getElementById('phone').value;
    const billingAddress = document.getElementById('billing-address').value;
    const shippingAddress = document.getElementById('shipping-address').value;
    const password = document.getElementById('password').value;

    try {
        const response = await fetchAPI('/user', {
            method: 'PUT',
            body: JSON.stringify({ email, phone, billingAddress, shippingAddress, password })
        });

        const data = await response.json();

        if (data.success) {
            displaySuccess('success-message', 'Profile updated successfully!');
            document.getElementById('password').value = '';
        } else {
            displayError('error-message', data.message || 'Update failed');
        }
    } catch (error) {
        displayError('error-message', error.message || 'Update failed');
    }
});

document.addEventListener('DOMContentLoaded', loadProfile);
