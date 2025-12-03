$(document).ready(function() {
    // Check authentication
    checkAuth();
    
    // Don't load menu items on page load - wait for user to click "Go to POS Menu"
    // Initialize cart
    cart = [];
    total = 0;
    
    // Load transaction history on dashboard load
    loadTransactionHistory();
    
    // Preview image on file select
    $('#productImage').on('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                $('#imagePreview').html(`<img src="${e.target.result}" class="img-thumbnail" style="max-width: 200px;" alt="Preview">`);
            };
            reader.readAsDataURL(file);
        }
    });
});

let cart = [];
let total = 0;

function checkAuth() {
    $.ajax({
        url: 'api/check_auth.php',
        method: 'GET',
        success: function(response) {
            if (!response.success || (response.user.role !== 'admin' && response.user.role !== 'super_admin')) {
                window.location.href = 'login.html';
            } else {
                $('#currentUser').text(response.user.username);
            }
        },
        error: function() {
            window.location.href = 'login.html';
        }
    });
}

function logout() {
    $.ajax({
        url: 'api/logout.php',
        method: 'POST',
        success: function() {
            window.location.href = 'login.html';
        }
    });
}

function loadMenuItems() {
    $.ajax({
        url: 'api/products.php',
        method: 'GET',
        success: function(response) {
            if (response.success) {
                const menuGrid = $('#menuGrid');
                menuGrid.empty();
                
                if (response.data.length === 0) {
                    menuGrid.append('<div class="col-12 text-center"><p>No menu items available. Add products to get started.</p></div>');
                } else {
                    response.data.forEach(product => {
                        const imagePath = product.image_path || 'assets/img/menu/1.jpg';
                        
                        // Smart title splitting - match the original design
                        let titleMain, titleSub;
                        const name = product.name;
                        
                        // Special cases for better title splitting
                        if (name === 'Backtrack Platter') {
                            titleMain = 'Backtrack Breakfast';
                            titleSub = 'Platter';
                        } else if (name === 'Eggs & Jam Slamwich') {
                            titleMain = 'Eggs & Jam';
                            titleSub = 'Slamwich';
                        } else if (name === 'Cassette Pancakes') {
                            titleMain = 'Cassette Stack';
                            titleSub = 'Pancakes';
                        } else {
                            // Split on common words
                            const nameParts = name.split(' ');
                            if (nameParts.length >= 2) {
                                // Take first word or two for main, rest for sub
                                if (nameParts[0] === 'The' || nameParts[0] === 'Vinyl') {
                                    titleMain = nameParts.slice(0, 2).join(' ');
                                    titleSub = nameParts.slice(2).join(' ') || nameParts[0];
                                } else {
                                    titleMain = nameParts[0];
                                    titleSub = nameParts.slice(1).join(' ') || nameParts[0];
                                }
                            } else {
                                titleMain = name;
                                titleSub = name;
                            }
                        }
                        
                        // Determine category based on product name
                        let category = 'Menu Item';
                        if (name.includes('Platter') || name.includes('Pancakes') || name.includes('Eggs') || name.includes('Slamwich')) {
                            category = 'Breakfast Throwbacks';
                        } else if (name.includes('Burger') || name.includes('Reuben') || name.includes('BLT')) {
                            category = 'Savory Spins';
                        } else if (name.includes('Mac') || name.includes('Tater') || name.includes('Chicken') || name.includes('Waffles')) {
                            category = 'Snack Attack';
                        } else if (name.includes('Milkshake') || name.includes('Sundae') || name.includes('Soda') || name.includes('Pop')) {
                            category = 'Sugar Rush';
                        }
                        
                        menuGrid.append(`
                            <div class="col-lg-4 col-sm-6 mb-4">
                                <div class="menu-item">
                                    <div class="menu-card-header">
                                        <div class="menu-card-title">
                                            <div class="menu-card-title-main">${titleMain}</div>
                                            <div class="menu-card-title-sub">${titleSub}</div>
                                        </div>
                                        <div class="menu-card-image">
                                            <img src="${imagePath}" alt="${product.name}"/>
                                        </div>
                                        <div class="menu-card-price">₱${parseFloat(product.price).toFixed(0)}</div>
                                    </div>
                                    <div class="menu-card-footer">
                                        <div>
                                            <div class="menu-caption-heading">${product.name}</div>
                                            <div class="menu-caption-subheading">${category}</div>
                                        </div>
                                        <button class="btn btn-primary btn-sm w-100" onclick="addToCart(${product.id}, '${product.name.replace(/'/g, "\\'")}', ${product.price})">Add to Cart</button>
                                    </div>
                                </div>
                            </div>
                        `);
                    });
                }
            }
        },
        error: function() {
            $('#menuGrid').html('<div class="col-12 text-center"><p class="text-danger">Error loading menu items</p></div>');
        }
    });
}

function addToCart(productId, productName, price) {
    const itemIndex = cart.findIndex(item => item.product_id === productId);
    
    if (itemIndex !== -1) {
        cart[itemIndex].quantity++;
        cart[itemIndex].subtotal = cart[itemIndex].quantity * cart[itemIndex].unit_price;
    } else {
        cart.push({
            product_id: productId,
            product_name: productName,
            unit_price: parseFloat(price),
            quantity: 1,
            subtotal: parseFloat(price)
        });
    }
    
    total = cart.reduce((sum, item) => sum + item.subtotal, 0);
    renderCart();
    $('#change-display').hide();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    total = cart.reduce((sum, item) => sum + item.subtotal, 0);
    renderCart();
    $('#change-display').hide();
}

function increaseQuantity(index) {
    cart[index].quantity++;
    cart[index].subtotal = cart[index].quantity * cart[index].unit_price;
    total = cart.reduce((sum, item) => sum + item.subtotal, 0);
    renderCart();
    $('#change-display').hide();
}

function decreaseQuantity(index) {
    if (cart[index].quantity > 1) {
        cart[index].quantity--;
        cart[index].subtotal = cart[index].quantity * cart[index].unit_price;
    } else {
        removeFromCart(index);
        return;
    }
    total = cart.reduce((sum, item) => sum + item.subtotal, 0);
    renderCart();
    $('#change-display').hide();
}

function renderCart() {
    const cartList = $('#cart-list');
    cartList.empty();
    
    cart.forEach((item, index) => {
        const li = $(`
            <li class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <strong>${item.product_name}</strong><br>
                    <div class="input-group input-group-sm mt-2">
                        <button class="btn btn-outline-secondary" onclick="decreaseQuantity(${index})">-</button>
                        <span class="input-group-text">${item.quantity}</span>
                        <button class="btn btn-outline-secondary" onclick="increaseQuantity(${index})">+</button>
                    </div>
                    <small class="text-muted">₱${item.unit_price.toFixed(2)} each</small>
                </div>
                <div class="text-end">
                    ₱${item.subtotal.toFixed(2)}<br>
                    <button class="btn btn-sm btn-danger mt-1" onclick="removeFromCart(${index})">Remove</button>
                </div>
            </li>
        `);
        cartList.append(li);
    });
    
    $('#total').text(total.toFixed(2));
}

function checkout() {
    const payment = parseFloat($('#payment').val()) || 0;
    const change = payment - total;
    
    if (cart.length === 0) {
        alert('Cart is empty. Please add items to cart.');
        return;
    }
    
    if (payment < total) {
        alert('Payment is not enough. Please enter a sufficient amount.');
        return;
    }
    
    // Create order
    const orderData = {
        items: cart.map(item => ({
            product_id: item.product_id,
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal: item.subtotal
        })),
        total_amount: total,
        payment_amount: payment,
        change_amount: change
    };
    
    $.ajax({
        url: 'api/orders.php',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(orderData),
        success: function(response) {
            if (response.success) {
                $('#change').text(change.toFixed(2));
                $('#change-display').show();
                
                // Clear cart after successful order
                setTimeout(function() {
                    cart = [];
                    total = 0;
                    renderCart();
                    $('#payment').val('');
                    $('#change-display').hide();
                    alert('Order processed successfully!');
                }, 2000);
            } else {
                alert(response.message || 'Failed to process order');
            }
        },
        error: function(xhr) {
            let message = 'Failed to process order';
            try {
                const response = JSON.parse(xhr.responseText);
                message = response.message || message;
            } catch(e) {}
            alert(message);
        }
    });
}

function showPOSMenu() {
    // Hide dashboard, show POS menu
    $('#dashboard').hide();
    $('#pos').show();
    
    // Load menu items if not already loaded
    if ($('#menuGrid').find('.col-lg-4').length === 0 || $('#menuGrid').text().includes('Loading')) {
        loadMenuItems();
    }
}

function showDashboard() {
    // Hide POS menu, show dashboard
    $('#pos').hide();
    $('#dashboard').show();
    
    // Clear cart when going back to dashboard
    cart = [];
    total = 0;
    renderCart();
    $('#payment').val('');
    $('#change-display').hide();
    
    // Reload transaction history
    loadTransactionHistory();
}

function loadTransactionHistory() {
    const dateStart = $('#cashierDateStart').val() || '';
    const dateEnd = $('#cashierDateEnd').val() || '';
    
    let url = 'api/orders.php';
    if (dateStart || dateEnd) {
        url += '?';
        if (dateStart) url += `date_start=${dateStart}&`;
        if (dateEnd) url += `date_end=${dateEnd}`;
    }
    
    $.ajax({
        url: url,
        method: 'GET',
        success: function(response) {
            if (response.success) {
                const tbody = $('#transactionTableBody');
                tbody.empty();
                
                if (response.data.length === 0) {
                    tbody.append('<tr><td colspan="6" class="text-center">No transactions found</td></tr>');
                } else {
                    response.data.forEach(order => {
                        tbody.append(`
                            <tr>
                                <td>#${order.id}</td>
                                <td>${order.cashier_name || 'N/A'}</td>
                                <td>₱${parseFloat(order.total_amount).toFixed(2)}</td>
                                <td>₱${parseFloat(order.payment_amount).toFixed(2)}</td>
                                <td>₱${parseFloat(order.change_amount).toFixed(2)}</td>
                                <td>${new Date(order.date_added).toLocaleString()}</td>
                            </tr>
                        `);
                    });
                }
                
                $('#transactionTotal').text(response.total_sum);
            }
        },
        error: function() {
            $('#transactionTableBody').html('<tr><td colspan="6" class="text-center text-danger">Error loading transaction history</td></tr>');
        }
    });
}

function createProduct() {
    const formData = new FormData();
    formData.append('name', $('#productName').val());
    formData.append('price', $('#productPrice').val());
    formData.append('image', $('#productImage')[0].files[0]);
    
    const errorDiv = $('#productErrorMessage');
    
    if (!$('#productName').val() || !$('#productPrice').val() || !$('#productImage')[0].files[0]) {
        errorDiv.text('All fields are required').removeClass('d-none');
        return;
    }
    
    $.ajax({
        url: 'api/products.php',
        method: 'POST',
        data: formData,
        processData: false,
        contentType: false,
        success: function(response) {
            if (response.success) {
                $('#addProductModal').modal('hide');
                $('#addProductForm')[0].reset();
                $('#imagePreview').empty();
                errorDiv.addClass('d-none');
                // Reload menu items if POS menu is visible
                if ($('#pos').is(':visible')) {
                    loadMenuItems();
                }
                alert('Product added successfully!');
            } else {
                errorDiv.text(response.message || 'Failed to add product').removeClass('d-none');
            }
        },
        error: function(xhr) {
            let message = 'Failed to add product';
            try {
                const response = JSON.parse(xhr.responseText);
                message = response.message || message;
            } catch(e) {}
            errorDiv.text(message).removeClass('d-none');
        }
    });
}

