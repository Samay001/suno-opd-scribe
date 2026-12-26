import { ClinicalNote, Segment } from './types';

export const sampleSegments: Segment[] = [
  {id:'s1',speaker:'1',role:'Doctor',text:'Namaste, kya problem ho rahi hai?',start:0,end:3},
  {id:'s2',speaker:'2',role:'Patient',text:'Sir teen din se fever hai, kal raat se body pain bhi hai.',start:4,end:9},
  {id:'s3',speaker:'1',role:'Doctor',text:'Cough hai? Breathing mein dikkat?',start:10,end:13},
  {id:'s4',speaker:'2',role:'Patient',text:'Thoda cough hai, breathing mein koi problem nahi hai.',start:14,end:19},
  {id:'s5',speaker:'1',role:'Doctor',text:'Diabetes ya BP? Koi allergy?',start:20,end:24},
  {id:'s6',speaker:'2',role:'Patient',text:'Mujhe diabetes ya BP nahi hai. Papa ko diabetes hai. Penicillin se allergy hai.',start:25,end:33},
  {id:'s7',speaker:'1',role:'Doctor',text:'Temperature 101 Fahrenheit hai. Viral infection ka suspicion hai. CBC karwa lena.',start:34,end:43},
  {id:'s8',speaker:'1',role:'Doctor',text:'Paanch din baad review karte hain. Actually, teen din baad aana.',start:44,end:49},
];

export const sampleNote: ClinicalNote = {
  roles: {'1':'Doctor','2':'Patient'},
  facts: [
    {id:'f1',section:'Chief complaints',text:'Fever, body ache and mild cough',status:'documented',source:'conversation',evidenceIds:['s2','s4']},
    {id:'f2',section:'History of present illness',text:'Fever for 3 days; body ache since last night',status:'documented',source:'conversation',evidenceIds:['s2']},
    {id:'f3',section:'Relevant negatives',text:'No breathing difficulty reported',status:'denied',source:'conversation',evidenceIds:['s4']},
    {id:'f4',section:'Medical history',text:'Patient denies diabetes and hypertension',status:'denied',source:'conversation',evidenceIds:['s5','s6']},
    {id:'f5',section:'Family history',text:'Father has diabetes',status:'documented',source:'conversation',evidenceIds:['s6']},
    {id:'f6',section:'Allergies',text:'Penicillin allergy reported',status:'documented',source:'conversation',evidenceIds:['s6']},
    {id:'f7',section:'Vitals & examination',text:'Temperature 101°F',status:'documented',source:'conversation',evidenceIds:['s7']},
    {id:'f8',section:'Assessment',text:'Viral infection suspected by doctor',status:'documented',source:'conversation',evidenceIds:['s7']},
    {id:'f9',section:'Investigations',text:'CBC advised',status:'documented',source:'conversation',evidenceIds:['s7']},
    {id:'f10',section:'Plan & follow-up',text:'Review after 3 days (corrected from 5 days)',status:'documented',source:'conversation',evidenceIds:['s8']},
  ],
  issues: [{id:'i1',title:'Allergy verification',detail:'Confirm the reported penicillin allergy before approval.',severity:'attention',resolved:false,evidenceIds:['s6']}],
};
