<?php
namespace App\Libraries;

final class PropertySlug
{
    public static function generate(string $title, callable $exists): string
    {
        $text = transliterator_transliterate('Any-Latin; Latin-ASCII; Lower()', $title);
        $base = trim(substr(trim(preg_replace('/[^a-z0-9]+/', '-', $text ?: ''), '-'), 0, 90), '-');
        $base = $base !== '' ? $base : 'property';
        $slug = $base;
        for ($suffix = 2; $exists($slug); $suffix++) {
            $ending = '-' . $suffix;
            $slug = rtrim(substr($base, 0, 90 - strlen($ending)), '-') . $ending;
        }
        return $slug;
    }
}
