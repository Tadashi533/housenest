<?php

namespace App\Controllers;

use CodeIgniter\RESTful\ResourceController;

abstract class ApiController extends ResourceController
{
    protected $format = 'json';

    /** Return only JSON objects, so malformed bodies never become server errors. */
    protected function jsonInput(): ?array
    {
        try {
            $body = trim((string) $this->request->getBody());
            if ($body === '' || $body[0] !== '{') {
                return null;
            }

            $input = json_decode($body, true, 64, JSON_THROW_ON_ERROR);
            return is_array($input) ? $input : null;
        } catch (\JsonException $error) {
            return null;
        }
    }

    protected function integerInRange($value, int $min, int $max): bool
    {
        if (!is_int($value) && !is_string($value)) {
            return false;
        }

        return filter_var($value, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => $min, 'max_range' => $max],
        ]) !== false;
    }

    protected function numberInRange($value, float $min, float $max): bool
    {
        return (is_int($value) || is_float($value) || is_string($value))
            && is_numeric($value)
            && is_finite((float) $value)
            && (float) $value >= $min
            && (float) $value <= $max;
    }
}
