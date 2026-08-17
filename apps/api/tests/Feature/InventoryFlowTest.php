<?php

namespace Tests\Feature;

use App\Models\Lot;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_salesperson_can_list_inventory_and_create_project(): void
    {
        $this->seed(DatabaseSeeder::class);
        $user = User::query()->where('email', 'ventas@erp.test')->first();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/inventory')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Urbanización Los Cedros');

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/projects', ['name' => 'Proyecto Norte', 'city' => 'Tarapoto'])
            ->assertCreated()
            ->assertJsonPath('name', 'Proyecto Norte');

        $lot = Lot::query()->where('status', 'available')->first();
        $lead = \App\Models\Lead::query()->first();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/reservations', [
                'lot_id' => $lot->id,
                'lead_id' => $lead->id,
                'amount' => 500,
                'method' => 'yape',
            ])
            ->assertCreated()
            ->assertJsonPath('amount', '500.00');
    }

    public function test_can_save_lot_polygon_on_plan(): void
    {
        $this->seed(DatabaseSeeder::class);
        $user = User::query()->where('email', 'ventas@erp.test')->first();
        $lot = Lot::query()->where('status', 'available')->first();

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/lots/{$lot->id}", [
                'polygon' => [
                    ['x' => 10, 'y' => 10],
                    ['x' => 20, 'y' => 10],
                    ['x' => 20, 'y' => 20],
                    ['x' => 10, 'y' => 20],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('polygon.0.x', 10);

        $file = \Illuminate\Http\UploadedFile::fake()->image('plano.jpg', 800, 600);
        $project = \App\Models\Project::query()->first();

        $this->actingAs($user, 'sanctum')
            ->post("/api/projects/{$project->id}/plan", ['plan' => $file])
            ->assertOk()
            ->assertJsonStructure(['plan_url']);
    }
}
