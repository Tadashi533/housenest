<?php

$routes->setDefaultNamespace('App\\Controllers');
$routes->setDefaultController('PublicApi');
$routes->setAutoRoute(false);

$routes->get('/', 'PublicApi::health');
$routes->get('api/v1/health', 'PublicApi::health');
$routes->get('api/v1/properties', 'PublicApi::properties');
$routes->get('api/v1/properties/(:segment)', 'PublicApi::property/$1');
$routes->get('api/v1/settings', 'PublicApi::settings');
$routes->post('api/v1/enquiries', 'PublicApi::enquiry');
$routes->post('api/v1/visits', 'PublicApi::visit');

$routes->post('api/v1/admin/login', 'Auth::login');
$routes->get('api/v1/admin/me', 'Auth::me', ['filter' => 'adminAuth']);
$routes->post('api/v1/admin/logout', 'Auth::logout');

$routes->group('api/v1/admin', ['filter' => 'adminAuth'], static function ($routes) {
    $routes->post('activity', 'Auth::activity');
    $routes->put('password', 'Auth::password');
    $routes->get('profile', 'Auth::me');
    $routes->put('profile', 'Auth::saveProfile');
    $routes->get('overview', 'AdminApi::overview');
    $routes->get('properties', 'AdminApi::properties');
    $routes->post('properties', 'AdminApi::saveProperty');
    $routes->put('properties/(:num)', 'AdminApi::saveProperty/$1');
    $routes->delete('properties/(:num)', 'AdminApi::deleteProperty/$1');
    $routes->get('agents', 'AdminApi::agents');
    $routes->post('agents', 'AdminApi::saveAgent');
    $routes->put('agents/(:num)', 'AdminApi::saveAgent/$1');
    $routes->delete('agents/(:num)', 'AdminApi::deleteAgent/$1');
    $routes->get('enquiries', 'AdminApi::enquiries');
    $routes->patch('enquiries/(:num)', 'AdminApi::updateEnquiry/$1');
    $routes->get('settings', 'AdminApi::settings');
    $routes->put('settings', 'AdminApi::saveSettings');
    $routes->post('uploads', 'AdminApi::upload');
});
