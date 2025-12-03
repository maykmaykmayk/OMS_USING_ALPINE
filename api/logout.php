<?php
require_once '../config/database.php';

header('Content-Type: application/json');

// Session is already started in database.php
session_destroy();
echo json_encode(['success' => true, 'message' => 'Logged out successfully']);
?>

