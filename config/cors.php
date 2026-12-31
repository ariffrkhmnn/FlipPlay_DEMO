<?php

/*
|--------------------------------------------------------------------------
| CORS (Cross-Origin Resource Sharing) — Modul 6
|--------------------------------------------------------------------------
| allowed_origins berisi alamat FRONTEND (bukan alamat API), lengkap dengan
| scheme dan tanpa tanda "/" di belakang. Atur lewat CORS_ALLOWED_ORIGINS di .env
| (pisahkan dengan koma). Setelah deploy, tambahkan domain *.vercel.app milik frontend.
| supports_credentials = false karena JWT dikirim lewat header Authorization.
*/

return [

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', env('CORS_ALLOWED_ORIGINS', 'http://127.0.0.1:5500,http://localhost:5500,http://localhost:5173'))
    ))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
