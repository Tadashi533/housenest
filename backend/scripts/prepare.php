<?php

$root = dirname(__DIR__);
$frameworkConfig = $root . '/vendor/codeigniter4/framework/app/Config';
$targetConfig = $root . '/app/Config';

if (!is_dir($frameworkConfig)) {
    fwrite(STDERR, "CodeIgniter framework files were not installed.\n");
    exit(1);
}

foreach (glob($frameworkConfig . '/*.php') ?: [] as $file) {
    $target = $targetConfig . '/' . basename($file);
    if (!is_file($target) && !copy($file, $target)) {
        fwrite(STDERR, 'Cannot copy framework configuration file: ' . basename($file) . "\n");
        exit(1);
    }
}

$sourceViews = $root . '/vendor/codeigniter4/framework/app/Views/errors';
$targetViews = $root . '/app/Views/errors';

if (is_dir($sourceViews) && !is_dir($targetViews)) {
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($sourceViews, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::SELF_FIRST
    );
    foreach ($iterator as $item) {
        $relative = substr($item->getPathname(), strlen($sourceViews) + 1);
        $target = $targetViews . '/' . $relative;
        if ($item->isDir()) {
            if (!is_dir($target) && !mkdir($target, 0775, true) && !is_dir($target)) {
                fwrite(STDERR, "Cannot create error view directory.\n");
                exit(1);
            }
        } elseif (!is_file($target)) {
            $directory = dirname($target);
            if (!is_dir($directory)) {
                mkdir($directory, 0775, true);
            }
            if (!copy($item->getPathname(), $target)) {
                fwrite(STDERR, "Cannot prepare framework error views.\n");
                exit(1);
            }
        }
    }
}

foreach (['cache', 'logs', 'session', 'uploads'] as $folder) {
    $location = $folder === 'uploads' ? $root . '/public/uploads' : $root . '/writable/' . $folder;
    if (!is_dir($location) && !mkdir($location, 0775, true) && !is_dir($location)) {
        fwrite(STDERR, "Could not create writable folder: {$folder}\n");
        exit(1);
    }
}

fwrite(STDOUT, "HouseNest CodeIgniter files prepared successfully.\n");
