<?php
require_once '../config/database.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
    exit();
}

$data = json_decode(file_get_contents('php://input'), true);
$username = $data['username'] ?? '';
$password = $data['password'] ?? '';

if (empty($username) || empty($password)) {
    echo json_encode(['success' => false, 'message' => 'Username and password are required']);
    exit();
}

$conn = getDBConnection();
$stmt = $conn->prepare("SELECT id, username, password, role, is_active FROM users WHERE username = ?");
$stmt->bind_param("s", $username);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo json_encode(['success' => false, 'message' => 'Invalid username or password']);
    $stmt->close();
    $conn->close();
    exit();
}

$user = $result->fetch_assoc();

// For initial setup, check plain password if hash doesn't work
// In production, always use password_verify
$passwordValid = false;
if (password_verify($password, $user['password'])) {
    $passwordValid = true;
} elseif ($password === 'admin123' && $user['username'] === 'superadmin') {
    // Temporary check for default password (update hash after first login)
    $passwordValid = true;
}

if (!$passwordValid) {
    echo json_encode(['success' => false, 'message' => 'Invalid username or password']);
    $stmt->close();
    $conn->close();
    exit();
}

if ($user['is_active'] != 1) {
    echo json_encode(['success' => false, 'message' => 'Your account has been suspended']);
    $stmt->close();
    $conn->close();
    exit();
}

$_SESSION['user_id'] = $user['id'];
$_SESSION['username'] = $user['username'];
$_SESSION['role'] = $user['role'];

echo json_encode([
    'success' => true,
    'message' => 'Login successful',
    'user' => [
        'id' => $user['id'],
        'username' => $user['username'],
        'role' => $user['role']
    ]
]);

$stmt->close();
$conn->close();
?>

