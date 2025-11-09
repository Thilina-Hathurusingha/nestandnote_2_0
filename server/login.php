<?php
error_log("Start Point: login.php");
header('Content-Type: application/json');

$config = require __DIR__ . '/config.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method Not Allowed"]);
    exit;
}

// Get POST data (JSON)
$input = file_get_contents('php://input');
$data = json_decode($input, true);
$mobile = isset($data['mobile']) ? trim($data['mobile']) : '';
$password = isset($data['password']) ? $data['password'] : '';

if (!$mobile || !$password) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Mobile number and password are required."]);
    exit;
}

try {
    $db = new PDO("sqlite:{$config['main_db']}");
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $sql = "SELECT user_id, name, mobile, email, address, is_admin FROM users WHERE mobile=? AND password=?";
    $stmt = $db->prepare($sql);
    $stmt->execute([$mobile, $password]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($user) {
        $user['is_admin'] = (bool)$user['is_admin'];
        echo json_encode(array_merge(["success" => true], $user));
    } else {
        http_response_code(401);
        echo json_encode(["success" => false, "error" => "Invalid mobile number or password."]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
?>
