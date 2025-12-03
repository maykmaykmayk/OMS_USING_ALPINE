<?php
require_once '../config/database.php';

header('Content-Type: application/json');

$conn = getDBConnection();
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
$conn->close();
?>

