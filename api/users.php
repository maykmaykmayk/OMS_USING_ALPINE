<?php
require_once '../config/database.php';

header('Content-Type: application/json');

$conn = getDBConnection();

// Check action parameter for POST requests
$data = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $data['action'] ?? $_GET['action'] ?? '';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        // Get all users (admins only)
        requireAdmin();
        
        $stmt = $conn->prepare("SELECT id, username, role, is_active, date_added FROM users WHERE role = 'admin' ORDER BY date_added DESC");
        $stmt->execute();
        $result = $stmt->get_result();
        
        $users = [];
        while ($row = $result->fetch_assoc()) {
            $users[] = $row;
        }
        
        echo json_encode(['success' => true, 'data' => $users]);
        $stmt->close();
        break;
        
    case 'POST':
        // Handle different actions via POST with action parameter
        if ($action === 'update_user') {
            // Update user status (suspend/activate)
            requireSuperAdmin();
            
            $userId = $data['id'] ?? 0;
            $isActive = $data['is_active'] ?? 1;
            
            if ($userId == 0) {
                echo json_encode(['success' => false, 'message' => 'User ID is required']);
                $conn->close();
                exit();
            }
            
            // Prevent suspending self
            if ($userId == $_SESSION['user_id']) {
                echo json_encode(['success' => false, 'message' => 'Cannot suspend your own account']);
                $conn->close();
                exit();
            }
            
            $stmt = $conn->prepare("UPDATE users SET is_active = ? WHERE id = ?");
            $stmt->bind_param("ii", $isActive, $userId);
            
            if ($stmt->execute()) {
                echo json_encode(['success' => true, 'message' => 'User status updated successfully']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to update user status']);
            }
            $stmt->close();
        } else {
            // Create new admin (super admin only)
            requireSuperAdmin();
            
            $username = $data['username'] ?? '';
            $password = $data['password'] ?? '';
            
            if (empty($username) || empty($password)) {
                echo json_encode(['success' => false, 'message' => 'Username and password are required']);
                $conn->close();
                exit();
            }
            
            // Check if username already exists
            $stmt = $conn->prepare("SELECT id FROM users WHERE username = ?");
            $stmt->bind_param("s", $username);
            $stmt->execute();
            if ($stmt->get_result()->num_rows > 0) {
                echo json_encode(['success' => false, 'message' => 'Username already exists']);
                $stmt->close();
                $conn->close();
                exit();
            }
            $stmt->close();
            
            // Create new admin
            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $conn->prepare("INSERT INTO users (username, password, role, is_active) VALUES (?, ?, 'admin', 1)");
            $stmt->bind_param("ss", $username, $hashedPassword);
            
            if ($stmt->execute()) {
                echo json_encode(['success' => true, 'message' => 'Admin account created successfully']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to create admin account']);
            }
            $stmt->close();
        }
        break;
        
    case 'PUT':
        // Handle PUT requests (backward compatibility)
        requireSuperAdmin();
        
        $data = json_decode(file_get_contents('php://input'), true);
        $userId = $data['id'] ?? 0;
        $isActive = $data['is_active'] ?? 1;
        
        if ($userId == 0) {
            echo json_encode(['success' => false, 'message' => 'User ID is required']);
            $conn->close();
            exit();
        }
        
        // Prevent suspending self
        if ($userId == $_SESSION['user_id']) {
            echo json_encode(['success' => false, 'message' => 'Cannot suspend your own account']);
            $conn->close();
            exit();
        }
        
        $stmt = $conn->prepare("UPDATE users SET is_active = ? WHERE id = ?");
        $stmt->bind_param("ii", $isActive, $userId);
        
        if ($stmt->execute()) {
            echo json_encode(['success' => true, 'message' => 'User status updated successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to update user status']);
        }
        $stmt->close();
        break;
        
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid request method']);
}

$conn->close();
?>
