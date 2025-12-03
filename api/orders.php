<?php
require_once '../config/database.php';

header('Content-Type: application/json');

$conn = getDBConnection();

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        // Get orders with date filtering
        requireAdmin();
        
        $dateStart = $_GET['date_start'] ?? '';
        $dateEnd = $_GET['date_end'] ?? '';
        
        $query = "
            SELECT o.id, o.total_amount, o.payment_amount, o.change_amount, o.date_added, 
                   CASE 
                       WHEN o.cashier_id IS NULL THEN 'Customer Order'
                       ELSE u.username 
                   END as cashier_name
            FROM orders o
            LEFT JOIN users u ON o.cashier_id = u.id
            WHERE 1=1
        ";
        
        $params = [];
        $types = '';
        
        if (!empty($dateStart)) {
            $query .= " AND DATE(o.date_added) >= ?";
            $params[] = $dateStart;
            $types .= 's';
        }
        
        if (!empty($dateEnd)) {
            $query .= " AND DATE(o.date_added) <= ?";
            $params[] = $dateEnd;
            $types .= 's';
        }
        
        $query .= " ORDER BY o.date_added DESC";
        
        $stmt = $conn->prepare($query);
        if (!empty($params)) {
            $stmt->bind_param($types, ...$params);
        }
        $stmt->execute();
        $result = $stmt->get_result();
        
        $orders = [];
        $totalSum = 0;
        while ($row = $result->fetch_assoc()) {
            $orders[] = $row;
            $totalSum += floatval($row['total_amount']);
        }
        
        echo json_encode([
            'success' => true,
            'data' => $orders,
            'total_sum' => number_format($totalSum, 2, '.', '')
        ]);
        $stmt->close();
        break;
        
    case 'POST':
        // Create new order (allow both logged in and guest orders)
        $data = json_decode(file_get_contents('php://input'), true);
        $items = $data['items'] ?? [];
        $totalAmount = floatval($data['total_amount'] ?? 0);
        $paymentAmount = floatval($data['payment_amount'] ?? 0);
        $changeAmount = floatval($data['change_amount'] ?? 0);
        
        // Get cashier_id if user is logged in, otherwise NULL for customer orders
        $cashierId = null;
        if (isLoggedIn() && isset($_SESSION['user_id'])) {
            $cashierId = $_SESSION['user_id'];
        }
        
        if (empty($items) || $totalAmount <= 0 || $paymentAmount < $totalAmount) {
            echo json_encode(['success' => false, 'message' => 'Invalid order data']);
            $conn->close();
            exit();
        }
        
        // Start transaction
        $conn->begin_transaction();
        
        try {
            // Create order (cashier_id can be NULL for customer orders)
            if ($cashierId !== null) {
                $stmt = $conn->prepare("INSERT INTO orders (cashier_id, total_amount, payment_amount, change_amount) VALUES (?, ?, ?, ?)");
                $stmt->bind_param("iddd", $cashierId, $totalAmount, $paymentAmount, $changeAmount);
            } else {
                $stmt = $conn->prepare("INSERT INTO orders (cashier_id, total_amount, payment_amount, change_amount) VALUES (NULL, ?, ?, ?)");
                $stmt->bind_param("ddd", $totalAmount, $paymentAmount, $changeAmount);
            }
            $stmt->execute();
            $orderId = $conn->insert_id;
            $stmt->close();
            
            // Create order items
            $stmt = $conn->prepare("INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?)");
            foreach ($items as $item) {
                $productId = $item['product_id'];
                $productName = $item['product_name'];
                $quantity = $item['quantity'];
                $unitPrice = floatval($item['unit_price']);
                $subtotal = floatval($item['subtotal']);
                
                $stmt->bind_param("iisidd", $orderId, $productId, $productName, $quantity, $unitPrice, $subtotal);
                $stmt->execute();
            }
            $stmt->close();
            
            // Commit transaction
            $conn->commit();
            echo json_encode(['success' => true, 'message' => 'Order created successfully', 'order_id' => $orderId]);
        } catch (Exception $e) {
            // Rollback transaction
            $conn->rollback();
            echo json_encode(['success' => false, 'message' => 'Failed to create order: ' . $e->getMessage()]);
        }
        break;
        
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid request method']);
}

$conn->close();
?>

