<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 12px; color: #1e293b; }
        h1 { font-size: 18px; margin: 0 0 4px; }
        h2 { font-size: 14px; margin: 24px 0 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
        .muted { color: #64748b; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        td, th { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
        .header { display: table; width: 100%; margin-bottom: 24px; }
        .col { display: table-cell; vertical-align: top; }
        .right { text-align: right; }
    </style>
</head>
<body>
    <div class="header">
        <div class="col">
            <h1>{{ $company->name ?: 'ERP Inmobiliario' }}</h1>
            <div class="muted">
                @if($company->ruc) RUC {{ $company->ruc }}<br>@endif
                {{ $company->address }} {{ $company->city }}<br>
                {{ $company->phone }} {{ $company->email }}
            </div>
        </div>
        <div class="col right">
            <strong>CONTRATO {{ $contract->number }}</strong><br>
            <span class="muted">{{ now()->translatedFormat('d \d\e F \d\e Y') }}</span>
        </div>
    </div>

    <p>
        Por el presente documento se deja constancia de la compraventa / separación del lote
        descrito a continuación, entre la inmobiliaria
        <strong>{{ $company->name ?: 'la empresa' }}</strong>
        y el cliente identificado.
    </p>

    <h2>Cliente</h2>
    <table>
        <tr><th>Nombre</th><td>{{ $contract->client?->person?->fullName() }}</td></tr>
        <tr><th>Documento</th><td>{{ strtoupper($contract->client?->person?->document_type?->value) }} {{ $contract->client?->person?->document_number }}</td></tr>
        <tr><th>Correo</th><td>{{ $contract->client?->person?->email }}</td></tr>
        <tr><th>Teléfono</th><td>{{ $contract->client?->person?->phone }}</td></tr>
    </table>

    <h2>Inmueble</h2>
    <table>
        <tr><th>Proyecto</th><td>{{ $contract->lot?->block?->stage?->urbanization?->project?->name }}</td></tr>
        <tr><th>Urbanización</th><td>{{ $contract->lot?->block?->stage?->urbanization?->name }}</td></tr>
        <tr><th>Etapa / Manzana</th><td>{{ $contract->lot?->block?->stage?->name }} / {{ $contract->lot?->block?->name }}</td></tr>
        <tr><th>Lote</th><td>{{ $contract->lot?->code }}</td></tr>
        <tr><th>Área</th><td>{{ $contract->lot?->area_m2 }} m²</td></tr>
        <tr><th>Precio</th><td>S/ {{ number_format((float) $contract->lot?->price, 2) }}</td></tr>
    </table>

    @if($contract->paymentPlan)
        <h2>Plan de pagos</h2>
        <table>
            <tr><th>Total</th><td>S/ {{ number_format((float) $contract->paymentPlan->total_amount, 2) }}</td></tr>
            <tr><th>Inicial</th><td>S/ {{ number_format((float) $contract->paymentPlan->down_payment, 2) }}</td></tr>
            <tr><th>Cuotas</th><td>{{ $contract->paymentPlan->installment_count }}</td></tr>
        </table>
    @endif

    <p class="muted" style="margin-top: 40px;">
        Documento generado automáticamente por el ERP Inmobiliario. La facturación electrónica SUNAT se integrará en una fase posterior.
    </p>
</body>
</html>
