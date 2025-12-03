<?php
/**
 * Script to insert default menu products into the database
 * Access this file via browser: http://localhost/retroeats/setup/insert_default_products.php
 * Run this once to populate the database with default menu items
 */

require_once '../config/database.php';

header('Content-Type: text/html; charset=utf-8');
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Insert Default Products - RetroEats POS</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        body {
            background: #f8f9fa;
            padding: 2rem;
        }
        .container {
            max-width: 800px;
            background: white;
            padding: 2rem;
            border-radius: 10px;
            box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        }
    </style>
</head>
<body>
    <div class="container">
        <h1 class="mb-4">Insert Default Products</h1>
        
        <?php
        try {
            $conn = getDBConnection();
            
            // Check if superadmin exists
            $stmt = $conn->prepare("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1");
            $stmt->execute();
            $result = $stmt->get_result();
            
            if ($result->num_rows === 0) {
                echo '<div class="alert alert-danger">Error: Super admin user not found. Please create the database first by running schema.sql</div>';
                $stmt->close();
                $conn->close();
                exit();
            }
            
            $superadmin = $result->fetch_assoc();
            $superadminId = $superadmin['id'];
            $stmt->close();
            
            // Default menu products
            $products = [
                ['Backtrack Platter', 249.00, 'assets/img/menu/1.jpg'],
                ['Eggs & Jam Slamwich', 159.00, 'assets/img/menu/2.jpg'],
                ['Cassette Pancakes', 179.00, 'assets/img/menu/3.jpg'],
                ['Rockin\' Burger Deluxe', 289.00, 'assets/img/menu/4.jpg'],
                ['The Rewind Reuben', 259.00, 'assets/img/menu/5.jpg'],
                ['The Boombox BLT', 189.00, 'assets/img/menu/6.jpg'],
                ['Neon Mac \'n\' Cheese', 139.00, 'assets/img/menu/7.jpg'],
                ['Tater Twist Basket', 149.00, 'assets/img/menu/8.jpg'],
                ['Vinyl Chicken & Waffles', 259.00, 'assets/img/menu/9.jpg'],
                ['Milkshake Mix Tape', 149.00, 'assets/img/menu/10.jpg'],
                ['Pop Tart Sundae', 179.00, 'assets/img/menu/11.jpg'],
                ['Soda Pop Floats', 129.00, 'assets/img/menu/12.jpg']
            ];
            
            $inserted = 0;
            $skipped = 0;
            $errors = [];
            
            $stmt = $conn->prepare("INSERT IGNORE INTO products (name, price, image_path, added_by, date_added) VALUES (?, ?, ?, ?, NOW())");
            
            foreach ($products as $product) {
                $name = $product[0];
                $price = $product[1];
                $imagePath = $product[2];
                
                // Check if product already exists
                $checkStmt = $conn->prepare("SELECT id FROM products WHERE name = ?");
                $checkStmt->bind_param("s", $name);
                $checkStmt->execute();
                $checkResult = $checkStmt->get_result();
                
                if ($checkResult->num_rows > 0) {
                    $skipped++;
                    $checkStmt->close();
                    continue;
                }
                $checkStmt->close();
                
                // Insert product
                $stmt->bind_param("sdsi", $name, $price, $imagePath, $superadminId);
                if ($stmt->execute()) {
                    $inserted++;
                } else {
                    $errors[] = "Failed to insert: $name - " . $stmt->error;
                }
            }
            
            $stmt->close();
            $conn->close();
            
            // Display results
            if ($inserted > 0) {
                echo '<div class="alert alert-success">';
                echo '<h5>Success!</h5>';
                echo "<p><strong>$inserted</strong> product(s) inserted successfully.</p>";
                if ($skipped > 0) {
                    echo "<p><strong>$skipped</strong> product(s) already existed and were skipped.</p>";
                }
                echo '</div>';
            } else if ($skipped > 0) {
                echo '<div class="alert alert-info">';
                echo '<h5>All products already exist!</h5>';
                echo "<p><strong>$skipped</strong> product(s) were already in the database.</p>";
                echo '</div>';
            }
            
            if (!empty($errors)) {
                echo '<div class="alert alert-warning">';
                echo '<h5>Some errors occurred:</h5>';
                echo '<ul>';
                foreach ($errors as $error) {
                    echo "<li>$error</li>";
                }
                echo '</ul>';
                echo '</div>';
            }
            
            echo '<hr>';
            echo '<h5>Inserted Products:</h5>';
            echo '<ul class="list-group">';
            foreach ($products as $product) {
                echo '<li class="list-group-item d-flex justify-content-between">';
                echo '<span>' . htmlspecialchars($product[0]) . '</span>';
                echo '<span class="badge bg-primary">₱' . number_format($product[1], 2) . '</span>';
                echo '</li>';
            }
            echo '</ul>';
            
            echo '<hr>';
            echo '<a href="../index.html" class="btn btn-primary">Go to Homepage</a> ';
            echo '<a href="../login.html" class="btn btn-secondary">Go to Login</a>';
            
        } catch (Exception $e) {
            echo '<div class="alert alert-danger">';
            echo '<h5>Error!</h5>';
            echo '<p>' . htmlspecialchars($e->getMessage()) . '</p>';
            echo '</div>';
        }
        ?>
    </div>
</body>
</html>

