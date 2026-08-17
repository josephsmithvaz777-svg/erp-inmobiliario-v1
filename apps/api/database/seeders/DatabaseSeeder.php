<?php

namespace Database\Seeders;

use App\Enums\LotStatus;
use App\Enums\UserRole;
use App\Models\Block;
use App\Models\Client;
use App\Models\CompanySetting;
use App\Models\Deal;
use App\Models\Lead;
use App\Models\Lot;
use App\Models\Person;
use App\Models\PipelineStage;
use App\Models\Project;
use App\Models\Stage;
use App\Models\Urbanization;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        CompanySetting::query()->firstOrCreate([]);

        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@erp.test'],
            [
                'name' => 'Manuel Gomez',
                'password' => Hash::make('password'),
                'role' => UserRole::Admin,
                'title' => 'Administrador',
            ]
        );

        User::query()->updateOrCreate(
            ['email' => 'ventas@erp.test'],
            [
                'name' => 'Ana Ventas',
                'password' => Hash::make('password'),
                'role' => UserRole::Sales,
                'title' => 'Asesora',
            ]
        );

        User::query()->updateOrCreate(
            ['email' => 'cobranza@erp.test'],
            [
                'name' => 'Luis Cobranza',
                'password' => Hash::make('password'),
                'role' => UserRole::Collections,
                'title' => 'Cobranza',
            ]
        );

        User::query()->updateOrCreate(
            ['email' => 'consulta@erp.test'],
            [
                'name' => 'Viewer',
                'password' => Hash::make('password'),
                'role' => UserRole::Viewer,
                'title' => 'Consulta',
            ]
        );

        $stages = [
            ['name' => 'Prospecto', 'slug' => 'prospecto', 'sort_order' => 1, 'color' => '#64748b'],
            ['name' => 'Visita', 'slug' => 'visita', 'sort_order' => 2, 'color' => '#0ea5e9'],
            ['name' => 'Separación', 'slug' => 'separacion', 'sort_order' => 3, 'color' => '#f59e0b'],
            ['name' => 'Contrato', 'slug' => 'contrato', 'sort_order' => 4, 'color' => '#0f766e'],
            ['name' => 'Cerrado', 'slug' => 'cerrado', 'sort_order' => 5, 'color' => '#166534'],
        ];

        foreach ($stages as $stage) {
            PipelineStage::query()->updateOrCreate(['slug' => $stage['slug']], $stage);
        }

        $project = Project::query()->updateOrCreate(
            ['code' => 'URB-01'],
            [
                'name' => 'Urbanización Los Cedros',
                'city' => 'Tarapoto',
                'description' => 'Proyecto demo de fase 1',
                'status' => 'active',
            ]
        );

        $samplePlan = database_path('seeders/files/plano.png');
        if (is_file($samplePlan)) {
            Storage::disk('public')->put('plans/plano.png', file_get_contents($samplePlan));
            $project->update(['plan_path' => 'plans/plano.png']);
        }

        $urbanization = Urbanization::query()->updateOrCreate(
            ['project_id' => $project->id, 'code' => 'LC'],
            ['name' => 'Los Cedros']
        );

        $stage = Stage::query()->updateOrCreate(
            ['urbanization_id' => $urbanization->id, 'code' => 'E1'],
            ['name' => 'Etapa 1']
        );

        $blockA = Block::query()->updateOrCreate(
            ['stage_id' => $stage->id, 'code' => 'A'],
            ['name' => 'Manzana A']
        );
        $blockB = Block::query()->updateOrCreate(
            ['stage_id' => $stage->id, 'code' => 'B'],
            ['name' => 'Manzana B']
        );

        foreach (range(1, 8) as $n) {
            Lot::query()->updateOrCreate(
                ['block_id' => $blockA->id, 'code' => 'LT-'.str_pad((string) $n, 2, '0', STR_PAD_LEFT)],
                [
                    'area_m2' => 120 + $n,
                    'front_m' => 8,
                    'depth_m' => 15,
                    'price' => 35000 + ($n * 1500),
                    'status' => $n <= 2 ? LotStatus::Reserved : ($n === 3 ? LotStatus::Sold : LotStatus::Available),
                ]
            );
        }

        foreach (range(1, 6) as $n) {
            Lot::query()->updateOrCreate(
                ['block_id' => $blockB->id, 'code' => 'LT-'.str_pad((string) $n, 2, '0', STR_PAD_LEFT)],
                [
                    'area_m2' => 140,
                    'front_m' => 10,
                    'depth_m' => 14,
                    'price' => 42000,
                    'status' => LotStatus::Available,
                ]
            );
        }

        $person = Person::query()->updateOrCreate(
            ['document_type' => 'dni', 'document_number' => '12345678'],
            [
                'first_name' => 'Juan',
                'last_name' => 'Pérez',
                'email' => 'juan.perez@correo.com',
                'phone' => '999111222',
                'address' => 'Tarapoto',
            ]
        );

        $lead = Lead::query()->updateOrCreate(
            ['person_id' => $person->id],
            ['assigned_user_id' => $admin->id, 'source' => 'Referido', 'status' => 'new']
        );

        $clientPerson = Person::query()->updateOrCreate(
            ['document_type' => 'dni', 'document_number' => '87654321'],
            [
                'first_name' => 'María',
                'last_name' => 'García',
                'email' => 'maria.garcia@correo.com',
                'phone' => '988777666',
            ]
        );

        Client::query()->firstOrCreate(
            ['person_id' => $clientPerson->id],
            ['notes' => 'Cliente demo']
        );

        $firstStage = PipelineStage::query()->where('slug', 'prospecto')->first();
        $lot = Lot::query()->where('status', LotStatus::Available)->first();

        if ($firstStage && $lot) {
            Deal::query()->updateOrCreate(
                ['title' => 'Interés MZ A LT 04'],
                [
                    'pipeline_stage_id' => $firstStage->id,
                    'lead_id' => $lead->id,
                    'lot_id' => $lot->id,
                    'amount' => $lot->price,
                ]
            );
        }
    }
}
