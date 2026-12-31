<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Role otomatis 'user' (default kolom). Password di-hash oleh cast 'hashed'.
        User::create(['name' => 'Rip', 'email' => 'rip@example.com', 'password' => 'password123']);
        User::create(['name' => 'Budi Santoso', 'email' => 'budi@example.com', 'password' => 'password123']);
        User::create(['name' => 'Citra Lestari', 'email' => 'citra@example.com', 'password' => 'password123']);
    }
}
