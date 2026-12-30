using { oliod.purchase as db } from '../db/schema';
using { Northwind } from './external/Northwind';

service PurchaseService {
    entity PurchaseRequests as projection on db.PurchaseRequests actions {
    action submit()  returns PurchaseRequests;
    action approve() returns PurchaseRequests;
    action reject(reason : String(200) @mandatory) returns PurchaseRequests;
  };
    entity Items as projection on db.Items;



    @readonly entity Suppliers as projection on Northwind.Suppliers {
    SupplierID, CompanyName, ContactName, City, Country
      };
}

annotate PurchaseService with @requires: ['Requester', 'Approver'];

annotate PurchaseService.PurchaseRequests with @(restrict: [
  { grant: 'READ',                                   to: ['Requester', 'Approver'] },
  { grant: ['CREATE', 'UPDATE', 'DELETE', 'submit'], to: 'Requester' },
  { grant: ['approve', 'reject'],                    to: 'Approver' }
]);