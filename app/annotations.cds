using PurchaseService from '../srv/purchase-service';

annotate PurchaseService.PurchaseRequests with {
  requestNo       @title: 'Request No';
  title           @title: 'Title';
  supplierID      @title: 'Supplier ID';
  supplierName    @title: 'Supplier';
  currency        @title: 'Currency';
  totalAmount     @title: 'Total';
  exchangeRate    @title: 'Rate to AUD';
  rateDate        @title: 'Rate Date';
  amountAUD       @title: 'Amount (AUD)';
  status          @title: 'Status';
  rejectionReason @title: 'Rejection Reason';
};

annotate PurchaseService.PurchaseRequests with @(
  // Display and workflow only; create requests via the .http file
  UI.CreateHidden: true,
  UI.UpdateHidden: true,
  UI.DeleteHidden: true,

    UI.HeaderInfo: {
    TypeName      : 'Purchase Request',
    TypeNamePlural: 'Purchase Requests',
    Title         : { Value: title },
    Description   : { Value: supplierName }
  },

   UI.SelectionFields: [ status, currency_code ],

     UI.LineItem: [
    { Value: requestNo },
    { Value: title },
    { Value: supplierName },
    { Value: currency_code },
    { Value: totalAmount },
    { Value: amountAUD },
    { Value: status }
  ],

    UI.Identification: [
    { $Type: 'UI.DataFieldForAction', Action: 'PurchaseService.submit',  Label: 'Submit' },
    { $Type: 'UI.DataFieldForAction', Action: 'PurchaseService.approve', Label: 'Approve' },
    { $Type: 'UI.DataFieldForAction', Action: 'PurchaseService.reject',  Label: 'Reject' }
  ],

    UI.FieldGroup #General: { Data: [
    { Value: requestNo }, { Value: supplierID }, { Value: supplierName },
    { Value: status }, { Value: rejectionReason }
  ]},

    UI.FieldGroup #Amounts: { Data: [
    { Value: currency_code }, { Value: totalAmount }, { Value: exchangeRate },
    { Value: rateDate }, { Value: amountAUD }
  ]},

    UI.Facets: [
    { $Type: 'UI.ReferenceFacet', Label: 'General', Target: '@UI.FieldGroup#General' },
    { $Type: 'UI.ReferenceFacet', Label: 'Amounts', Target: '@UI.FieldGroup#Amounts' },
    { $Type: 'UI.ReferenceFacet', Label: 'Items',   Target: 'items/@UI.LineItem' }
  ]
);


annotate PurchaseService.Items with @(
  UI.LineItem: [
    { Value: product,   Label: 'Product' },
    { Value: quantity,  Label: 'Quantity' },
    { Value: unitPrice, Label: 'Unit Price' }
  ]
);