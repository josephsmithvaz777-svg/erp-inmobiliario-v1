<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Client;
use App\Models\Deal;
use App\Models\Lead;
use App\Models\Person;
use App\Models\PipelineStage;
use Illuminate\Http\Request;

class CrmController extends Controller
{
    public function clients()
    {
        return response()->json([
            'data' => Client::query()->with('person')->latest()->get(),
        ]);
    }

    public function storeClient(Request $request)
    {
        $data = $this->personRules($request);
        $person = Person::query()->create($data);
        $client = Client::query()->create([
            'person_id' => $person->id,
            'notes' => $request->input('notes'),
        ]);

        return response()->json($client->load('person'), 201);
    }

    public function leads()
    {
        return response()->json([
            'data' => Lead::query()->with(['person', 'assignee'])->latest()->get(),
        ]);
    }

    public function storeLead(Request $request)
    {
        $data = $this->personRules($request);
        $person = Person::query()->create($data);
        $lead = Lead::query()->create([
            'person_id' => $person->id,
            'assigned_user_id' => $request->user()->id,
            'source' => $request->input('source'),
            'status' => 'new',
        ]);

        return response()->json($lead->load('person'), 201);
    }

    public function convertLead(Request $request, Lead $lead)
    {
        $client = Client::query()->firstOrCreate(
            ['person_id' => $lead->person_id],
            ['notes' => 'Convertido desde prospecto']
        );
        $lead->update(['status' => 'converted']);

        return response()->json($client->load('person'));
    }

    public function pipeline()
    {
        $stages = PipelineStage::query()
            ->with(['deals.lead.person', 'deals.lot'])
            ->orderBy('sort_order')
            ->get();

        return response()->json(['data' => $stages]);
    }

    public function storeDeal(Request $request)
    {
        $data = $request->validate([
            'pipeline_stage_id' => ['required', 'exists:pipeline_stages,id'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'lot_id' => ['nullable', 'exists:lots,id'],
            'title' => ['required', 'string', 'max:255'],
            'amount' => ['nullable', 'numeric'],
        ]);

        return response()->json(Deal::query()->create($data)->load(['lead.person', 'lot']), 201);
    }

    public function moveDeal(Request $request, Deal $deal)
    {
        $data = $request->validate([
            'pipeline_stage_id' => ['required', 'exists:pipeline_stages,id'],
        ]);
        $deal->update($data);

        return response()->json($deal->fresh(['lead.person', 'lot', 'pipelineStage']));
    }

    public function activities(Request $request)
    {
        $query = Activity::query()->with(['user', 'lead.person', 'client.person'])->latest('happened_at');

        if ($request->filled('lead_id')) {
            $query->where('lead_id', $request->integer('lead_id'));
        }

        return response()->json(['data' => $query->limit(100)->get()]);
    }

    public function storeActivity(Request $request)
    {
        $data = $request->validate([
            'lead_id' => ['nullable', 'exists:leads,id'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'deal_id' => ['nullable', 'exists:deals,id'],
            'type' => ['required', 'in:note,call,visit,email'],
            'subject' => ['nullable', 'string', 'max:255'],
            'body' => ['nullable', 'string'],
            'happened_at' => ['nullable', 'date'],
        ]);

        $data['user_id'] = $request->user()->id;
        $data['happened_at'] ??= now();

        return response()->json(Activity::query()->create($data)->load('user'), 201);
    }

    private function personRules(Request $request): array
    {
        return $request->validate([
            'document_type' => ['required', 'in:dni,ruc,ce,passport'],
            'document_number' => ['required', 'string', 'max:20'],
            'first_name' => ['required', 'string', 'max:120'],
            'last_name' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
        ]);
    }
}
