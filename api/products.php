<?php
require_once '../config/database.php';

header('Content-Type: application/json');

$conn = getDBConnection();

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        // Get all products (public access allowed for customer ordering)
        $stmt = $conn->prepare("
            SELECT p.id, p.name, p.price, p.image_path, p.date_added, u.username as added_by_name
            FROM products p
            LEFT JOIN users u ON p.added_by = u.id
            ORDER BY p.date_added DESC
        ");
        $stmt->execute();
        $result = $stmt->get_result();
        
        $products = [];
        while ($row = $result->fetch_assoc()) {
            $products[] = $row;
        }
        
        echo json_encode(['success' => true, 'data' => $products]);
        $stmt->close();
        break;
        
    case 'POST':
        // Create new product
        requireAdmin();
        
        $name = $_POST['name'] ?? '';
        $price = $_POST['price'] ?? 0;
        $addedBy = $_SESSION['user_id'];
        
        if (empty($name) || $price <= 0) {
            echo json_encode(['success' => false, 'message' => 'Product name and valid price are required']);
            $conn->close();
            exit();
        }
        
        // Handle image upload
        $imagePath = null;
        if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = '../assets/img/products/';
            if (!file_exists($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }
            
            $fileExtension = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
            $fileName = uniqid('product_') . '.' . $fileExtension;
            $targetPath = $uploadDir . $fileName;
            
            if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
                $imagePath = 'assets/img/products/' . $fileName;
            }
        }
        
        $stmt = $conn->prepare("INSERT INTO products (name, price, image_path, added_by) VALUES (?, ?, ?, ?)");
        $stmt->bind_param("sdsi", $name, $price, $imagePath, $addedBy);
        
        if ($stmt->execute()) {
            echo json_encode(['success' => true, 'message' => 'Product added successfully', 'id' => $conn->insert_id]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to add product']);
        }
        $stmt->close();
        break;
        
    case 'DELETE':
        // Delete product
        requireAdmin();
        
        $productId = $_GET['id'] ?? 0;
        if ($productId == 0) {
            echo json_encode(['success' => false, 'message' => 'Product ID is required']);
            $conn->close();
            exit();
        }
        
        // Get image path before deleting
        $stmt = $conn->prepare("SELECT image_path FROM products WHERE id = ?");
        $stmt->bind_param("i", $productId);
        $stmt->execute();
        $result = $stmt->get_result();
        $product = $result->fetch_assoc();
        $stmt->close();
        
        // Delete product
        $stmt = $conn->prepare("DELETE FROM products WHERE id = ?");
        $stmt->bind_param("i", $productId);
        
        if ($stmt->execute()) {
            // Delete image file if exists
            if ($product && $product['image_path']) {
                $imageFile = '../' . $product['image_path'];
                if (file_exists($imageFile)) {
                    unlink($imageFile);
                }
            }
            echo json_encode(['success' => true, 'message' => 'Product deleted successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to delete product']);
        }
        $stmt->close();
        break;
        
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid request method']);
}

$conn->close();
?>

