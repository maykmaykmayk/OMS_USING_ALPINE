$(document).ready(function() {
    // Check authentication
    checkAuth();
    
    // Load initial data
    loadAdmins();
    loadProducts();
    loadReports();
    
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

function checkAuth() {
    // Check if user is logged in
    $.ajax({
        url: 'api/check_auth.php',
        method: 'GET',
        success: function(response) {
            if (!response.success || response.user.role !== 'super_admin') {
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

function loadAdmins() {
    $.ajax({
        url: 'api/users.php',
        method: 'GET',
        success: function(response) {
            if (response.success) {
                const tbody = $('#adminsTableBody');
                tbody.empty();
                
                if (response.data.length === 0) {
                    tbody.append('<tr><td colspan="6" class="text-center">No admin accounts found</td></tr>');
                } else {
                    response.data.forEach(admin => {
                        const statusBadge = admin.is_active == 1 
                            ? '<span class="badge bg-success">Active</span>'
                            : '<span class="badge bg-danger">Suspended</span>';
                        
                        const actionBtn = admin.is_active == 1
                            ? `<button class="btn btn-sm btn-warning" onclick="suspendUser(${admin.id})">Suspend</button>`
                            : `<button class="btn btn-sm btn-success" onclick="activateUser(${admin.id})">Activate</button>`;
                        
                        tbody.append(`
                            <tr>
                                <td>${admin.id}</td>
                                <td>${admin.username}</td>
                                <td>${admin.role}</td>
                                <td>${statusBadge}</td>
                                <td>${new Date(admin.date_added).toLocaleString()}</td>
                                <td>${actionBtn}</td>
                            </tr>
                        `);
                    });
                }
            }
        },
        error: function() {
            $('#adminsTableBody').html('<tr><td colspan="6" class="text-center text-danger">Error loading admin accounts</td></tr>');
        }
    });
}

function loadProducts() {
    $.ajax({
        url: 'api/products.php',
        method: 'GET',
        success: function(response) {
            if (response.success) {
                const tbody = $('#productsTableBody');
                tbody.empty();
                
                if (response.data.length === 0) {
                    tbody.append('<tr><td colspan="7" class="text-center">No products found</td></tr>');
                } else {
                    response.data.forEach(product => {
                        const imagePath = product.image_path || 'assets/img/menu/1.jpg';
                        tbody.append(`
                            <tr>
                                <td>${product.id}</td>
                                <td><img src="${imagePath}" alt="${product.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px;"></td>
                                <td>${product.name}</td>
                                <td>₱${parseFloat(product.price).toFixed(2)}</td>
                                <td>${product.added_by_name || 'N/A'}</td>
                                <td>${new Date(product.date_added).toLocaleString()}</td>
                                <td>
                                    <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id})">Delete</button>
                                </td>
                            </tr>
                        `);
                    });
                }
            }
        },
        error: function() {
            $('#productsTableBody').html('<tr><td colspan="7" class="text-center text-danger">Error loading products</td></tr>');
        }
    });
}

function loadReports() {
    const dateStart = $('#dateStart').val() || '';
    const dateEnd = $('#dateEnd').val() || '';
    
    let url = 'api/reports.php';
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
                const tbody = $('#reportsTableBody');
                tbody.empty();
                
                if (response.data.length === 0) {
                    tbody.append('<tr><td colspan="6" class="text-center">No transactions found</td></tr>');
                } else {
                    response.data.forEach(order => {
                        tbody.append(`
                            <tr>
                                <td>${order.id}</td>
                                <td>${order.cashier_name || 'N/A'}</td>
                                <td>₱${parseFloat(order.total_amount).toFixed(2)}</td>
                                <td>₱${parseFloat(order.payment_amount).toFixed(2)}</td>
                                <td>₱${parseFloat(order.change_amount).toFixed(2)}</td>
                                <td>${new Date(order.date_added).toLocaleString()}</td>
                            </tr>
                        `);
                    });
                }
                
                $('#totalAmount').text(response.total_sum);
            }
        },
        error: function() {
            $('#reportsTableBody').html('<tr><td colspan="6" class="text-center text-danger">Error loading reports</td></tr>');
        }
    });
}

function createAdmin() {
    const username = $('#adminUsername').val();
    const password = $('#adminPassword').val();
    const errorDiv = $('#adminErrorMessage');
    
    if (!username || !password) {
        errorDiv.text('Username and password are required').removeClass('d-none');
        return;
    }
    
    $.ajax({
        url: 'api/users.php',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ username, password }),
        success: function(response) {
            if (response.success) {
                $('#addAdminModal').modal('hide');
                $('#addAdminForm')[0].reset();
                errorDiv.addClass('d-none');
                loadAdmins();
                alert('Admin account created successfully!');
            } else {
                errorDiv.text(response.message || 'Failed to create admin').removeClass('d-none');
            }
        },
        error: function(xhr) {
            let message = 'Failed to create admin account';
            try {
                const response = JSON.parse(xhr.responseText);
                message = response.message || message;
            } catch(e) {}
            errorDiv.text(message).removeClass('d-none');
        }
    });
}

function suspendUser(userId) {
    if (!confirm('Are you sure you want to suspend this admin account?')) {
        return;
    }
    
    $.ajax({
        url: 'api/users.php',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ action: 'update_user', id: userId, is_active: 0 }),
        success: function(response) {
            if (response.success) {
                loadAdmins();
                alert('Admin account suspended successfully!');
            } else {
                alert(response.message || 'Failed to suspend admin');
            }
        },
        error: function(xhr) {
            let message = 'Failed to suspend admin';
            try {
                const response = JSON.parse(xhr.responseText);
                message = response.message || message;
            } catch(e) {}
            alert(message);
        }
    });
}

function activateUser(userId) {
    $.ajax({
        url: 'api/users.php',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ action: 'update_user', id: userId, is_active: 1 }),
        success: function(response) {
            if (response.success) {
                loadAdmins();
                alert('Admin account activated successfully!');
            } else {
                alert(response.message || 'Failed to activate admin');
            }
        },
        error: function(xhr) {
            let message = 'Failed to activate admin';
            try {
                const response = JSON.parse(xhr.responseText);
                message = response.message || message;
            } catch(e) {}
            alert(message);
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
                loadProducts();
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

function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }
    
    $.ajax({
        url: `api/products.php?id=${productId}`,
        method: 'DELETE',
        success: function(response) {
            if (response.success) {
                loadProducts();
                alert('Product deleted successfully!');
            } else {
                alert(response.message || 'Failed to delete product');
            }
        },
        error: function(xhr) {
            let message = 'Failed to delete product';
            try {
                const response = JSON.parse(xhr.responseText);
                message = response.message || message;
            } catch(e) {}
            alert(message);
        }
    });
}

function printPDF() {
    const dateStart = $('#dateStart').val() || '';
    const dateEnd = $('#dateEnd').val() || '';
    
    let url = 'api/reports.php';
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
                const { jsPDF } = window.jspdf;
                const doc = new jsPDF();
                
                // Title
                doc.setFontSize(18);
                doc.text('RetroEats Transaction Report', 105, 20, { align: 'center' });
                
                // Date range
                if (dateStart || dateEnd) {
                    doc.setFontSize(12);
                    doc.text(`Period: ${dateStart || 'Start'} to ${dateEnd || 'End'}`, 105, 30, { align: 'center' });
                }
                
                // Table headers
                let y = 50;
                doc.setFontSize(10);
                doc.text('Order ID', 10, y);
                doc.text('Cashier', 30, y);
                doc.text('Total', 60, y);
                doc.text('Payment', 90, y);
                doc.text('Change', 120, y);
                doc.text('Date', 150, y);
                
                y += 10;
                
                // Table rows
                response.data.forEach(order => {
                    if (y > 270) {
                        doc.addPage();
                        y = 20;
                    }
                    
                    doc.text(order.id.toString(), 10, y);
                    doc.text((order.cashier_name || 'N/A').substring(0, 15), 30, y);
                    doc.text('PHP ' + parseFloat(order.total_amount).toFixed(2), 60, y);
                    doc.text('PHP ' + parseFloat(order.payment_amount).toFixed(2), 90, y);
                    doc.text('PHP ' + parseFloat(order.change_amount).toFixed(2), 120, y);
                    doc.text(new Date(order.date_added).toLocaleDateString(), 150, y);
                    y += 7;
                });
                
                // Total
                y += 5;
                doc.setFontSize(12);
                doc.setFont(undefined, 'bold');
                doc.text('Total: PHP ' + response.total_sum, 105, y, { align: 'center' });
                
                // Save PDF
                doc.save(`RetroEats_Report_${dateStart || 'all'}_${dateEnd || 'date'}.pdf`);
            }
        },
        error: function() {
            alert('Error generating PDF report');
        }
    });
}

