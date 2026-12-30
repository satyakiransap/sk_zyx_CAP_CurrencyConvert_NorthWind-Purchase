namespace oliod.purchase;

using { cuid, managed, Currency } from '@sap/cds/common';

type Status : String(10) enum { 
    Draft; Submitted; Approved; Rejected;
}  

entity PurchaseRequests : cuid, managed {
    requestNo : String(10);
    title : String(100) @mandatory;
    supplierID :Integer; // links to Northwind in step 5
    currency : Currency;
    totalAmount : Decimal(15,2);
    exchangeRate : Decimal(15,2);
    rateDate : Date;
    amountAUD : Decimal(15,2);
    status : Status default 'Draft';
    supplierName : String(100);
    rejectionReason : String(200);
    items : Composition of many Items on items.request = $self;
}

entity Items : cuid {
    request : Association to PurchaseRequests;
    product : String(100);
    quantity : Integer;
    unitPrice : Decimal(15,2);
}