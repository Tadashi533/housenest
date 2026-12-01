<?php
require __DIR__ . '/../app/Libraries/PropertySlug.php';

use App\Libraries\PropertySlug;

$none = static fn (string $slug): bool => false;
$check = static function (bool $ok, string $message): void {
    if (!$ok) {
        throw new RuntimeException($message);
    }
    echo 'PASS ' . $message . PHP_EOL;
};
$check(PropertySlug::generate('Beautiful Family Home!', $none) === 'beautiful-family-home', 'Slugs are generated from property titles');
$check(PropertySlug::generate('Café & Résidence', $none) === 'cafe-residence', 'Accents and punctuation are normalized');
$check(PropertySlug::generate('!!!', $none) === 'property', 'Non-word titles have a safe fallback');
$exists = static fn (string $slug): bool => in_array($slug, ['family-home', 'family-home-2'], true);
$check(PropertySlug::generate('Family Home', $exists) === 'family-home-3', 'Duplicate titles receive unique suffixes');
$longTitle = str_repeat('lovely home ', 16);
$first = PropertySlug::generate($longTitle, $none);
$second = PropertySlug::generate($longTitle, static fn (string $slug): bool => $slug === $first);
$check(strlen($second) <= 90 && $second !== $first && str_ends_with($second, '-2'), 'Long duplicate slugs remain within the database limit');
