<?php

namespace App\Http\Controllers\Api;

use App\Enums\LotStatus;
use App\Http\Controllers\Controller;
use App\Models\Block;
use App\Models\Lot;
use App\Models\Project;
use App\Models\Stage;
use App\Models\Urbanization;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class InventoryController extends Controller
{
    public function tree()
    {
        $projects = Project::query()
            ->with(['urbanizations.stages.blocks.lots'])
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $projects]);
    }

    public function show(Project $project)
    {
        $project->load(['urbanizations.stages.blocks.lots']);

        return response()->json($project);
    }

    public function uploadPlan(Request $request, Project $project)
    {
        $request->validate([
            'plan' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf,svg', 'max:20480'],
        ]);

        if ($project->plan_path) {
            Storage::disk('public')->delete($project->plan_path);
        }

        $uploaded = $request->file('plan');
        $ext = strtolower($uploaded->getClientOriginalExtension() ?: 'bin');
        $filename = pathinfo($uploaded->hashName(), PATHINFO_FILENAME).'.'.$ext;
        $path = $uploaded->storeAs('plans', $filename, 'public');
        $project->update(['plan_path' => $path]);

        return response()->json($project->fresh());
    }

    public function deletePlan(Project $project)
    {
        if ($project->plan_path) {
            Storage::disk('public')->delete($project->plan_path);
            $project->update(['plan_path' => null]);
        }

        Lot::query()
            ->whereHas('block.stage.urbanization', fn ($query) => $query->where('project_id', $project->id))
            ->update(['polygon' => null]);

        return response()->json($project->fresh());
    }

    public function storeProject(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50'],
            'city' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
        ]);

        return response()->json(Project::query()->create($data), 201);
    }

    public function updateProject(Request $request, Project $project)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50'],
            'city' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $project->update($data);

        return response()->json($project);
    }

    public function destroyProject(Project $project)
    {
        if ($project->plan_path) {
            Storage::disk('public')->delete($project->plan_path);
        }

        $project->delete();

        return response()->json(['ok' => true]);
    }

    public function storeUrbanization(Request $request, Project $project)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50'],
        ]);

        return response()->json($project->urbanizations()->create($data), 201);
    }

    public function updateUrbanization(Request $request, Urbanization $urbanization)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50'],
        ]);

        $urbanization->update($data);

        return response()->json($urbanization);
    }

    public function destroyUrbanization(Urbanization $urbanization)
    {
        $urbanization->delete();

        return response()->json(['ok' => true]);
    }

    public function storeStage(Request $request, Urbanization $urbanization)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50'],
        ]);

        return response()->json($urbanization->stages()->create($data), 201);
    }

    public function updateStage(Request $request, Stage $stage)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50'],
        ]);

        $stage->update($data);

        return response()->json($stage);
    }

    public function destroyStage(Stage $stage)
    {
        $stage->delete();

        return response()->json(['ok' => true]);
    }

    public function storeBlock(Request $request, Stage $stage)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50'],
        ]);

        return response()->json($stage->blocks()->create($data), 201);
    }

    public function updateBlock(Request $request, Block $block)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50'],
        ]);

        $block->update($data);

        return response()->json($block);
    }

    public function destroyBlock(Block $block)
    {
        $block->delete();

        return response()->json(['ok' => true]);
    }

    public function storeLot(Request $request, Block $block)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:50'],
            'area_m2' => ['nullable', 'numeric'],
            'front_m' => ['nullable', 'numeric'],
            'depth_m' => ['nullable', 'numeric'],
            'price' => ['nullable', 'numeric'],
            'notes' => ['nullable', 'string'],
            'polygon' => ['nullable', 'array', 'min:3'],
            'polygon.*.x' => ['required_with:polygon', 'numeric', 'between:0,100'],
            'polygon.*.y' => ['required_with:polygon', 'numeric', 'between:0,100'],
        ]);

        $data['status'] = LotStatus::Available;

        return response()->json($block->lots()->create($data), 201);
    }

    public function updateLot(Request $request, Lot $lot)
    {
        $data = $request->validate([
            'code' => ['sometimes', 'string', 'max:50'],
            'area_m2' => ['nullable', 'numeric'],
            'front_m' => ['nullable', 'numeric'],
            'depth_m' => ['nullable', 'numeric'],
            'price' => ['nullable', 'numeric'],
            'notes' => ['nullable', 'string'],
            'status' => ['sometimes', Rule::enum(LotStatus::class)],
            'polygon' => ['nullable', 'array', 'min:3'],
            'polygon.*.x' => ['required_with:polygon', 'numeric', 'between:0,100'],
            'polygon.*.y' => ['required_with:polygon', 'numeric', 'between:0,100'],
        ]);

        $lot->update($data);

        return response()->json($lot->fresh('block'));
    }

    public function destroyLot(Lot $lot)
    {
        if ($lot->reservations()->exists()) {
            throw ValidationException::withMessages([
                'lot' => ['No se puede eliminar: el lote tiene separaciones. Elimínalas en Ventas → Separaciones.'],
            ]);
        }

        if (\App\Models\PaymentPlan::query()->where('lot_id', $lot->id)->exists()) {
            throw ValidationException::withMessages([
                'lot' => ['No se puede eliminar: el lote tiene un plan de pagos. Elimínalo en Ventas → Pagos y cuotas.'],
            ]);
        }

        $lot->delete();

        return response()->json(['ok' => true]);
    }
}
