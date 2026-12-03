import { QuizService } from './quiz.service';
import { ForbiddenException } from '@nestjs/common';
describe('Quiz access boundary',()=>{
 const user:any={userId:'student',role:'student'};
 let service:QuizService; let access:any; let forward:jest.SpyInstance;
 beforeEach(()=>{access={requireMember:jest.fn().mockResolvedValue({membership:'student'}),requireManager:jest.fn()};service=new QuizService(access,{} as any);forward=jest.spyOn(service,'forward');});
 it('rejects exam substituted from another class',async()=>{
   forward.mockResolvedValue({classId:'class-B'});
   await expect(service.start('class-A','exam',user)).rejects.toBeInstanceOf(ForbiddenException);
   expect(forward).toHaveBeenCalledTimes(1);
 });
 it('rejects another student attempt before mutation',async()=>{
   forward.mockResolvedValue({studentId:'other',examId:'exam'});
   await expect(service.attempt('attempt','/submit','POST',{},user)).rejects.toBeInstanceOf(ForbiddenException);
   expect(forward).toHaveBeenCalledTimes(1);
 });
 it('forwards authenticated student identity',async()=>{
   forward.mockResolvedValueOnce({studentId:'student',examId:'exam'}).mockResolvedValueOnce({classId:'class'}).mockResolvedValueOnce({ok:true});
   await service.attempt('attempt','/submit','POST',{studentId:'forged'},user);
   expect(forward).toHaveBeenLastCalledWith('/attempts/attempt/submit','POST',{studentId:'student'});
 });
 it('lists published exams for the authenticated student',async()=>{
   forward.mockResolvedValue({exams:[]});
   await expect(service.publishedExams('class-A',user)).resolves.toEqual({exams:[]});
   expect(forward).toHaveBeenCalledWith('/exams?classId=class-A&studentId=student');
 });
 it('rejects non-student membership before listing exams',async()=>{
   access.requireMember.mockResolvedValue({membership:'instructor'});
   await expect(service.publishedExams('class-A',user)).rejects.toBeInstanceOf(ForbiddenException);
   expect(forward).not.toHaveBeenCalled();
 });
});
