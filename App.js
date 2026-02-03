import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TextInput, Text, TouchableOpacity, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StatusBar, Alert } from 'react-native';
import { CheckCircle2, Circle, Plus, Trash2, ChevronDown, ChevronRight, Flame, Star, Coffee, Calendar as CalendarIcon, Clock, X } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Calendar from 'expo-calendar';
import { supabase } from './lib/supabase';

export default function App() {
  const [task, setTask] = useState('');
  const [currentPriority, setCurrentPriority] = useState('low');
  const [taskList, setTaskList] = useState([]);
  const [showCompleted, setShowCompleted] = useState(false);
  
  // --- 时间选择相关状态 ---
  const [dueDate, setDueDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState('date'); // 'date' or 'time'

  const priorityWeight = { high: 3, medium: 2, low: 1 };

  useEffect(() => {
    // 1. 初始化数据库监听
    fetchTasks();
    const subscription = supabase
      .channel('tasks')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, fetchTasks)
      .subscribe();

    // 2. 申请日历权限 (仅询问一次)
    (async () => {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== 'granted') {
        // 用户拒绝也没关系，只是日历同步功能不能用，不影响 App 运行
        console.log('日历权限未授予');
      }
    })();

    return () => subscription.unsubscribe();
  }, []);

  const fetchTasks = async () => {
    const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
    if (data) setTaskList(data);
  };

  // --- 日历核心逻辑 ---
  async function getDefaultCalendarSource() {
    const defaultCalendar = await Calendar.getDefaultCalendarAsync();
    return defaultCalendar.source;
  }

  async function createCalendarEvent(title, startDate) {
    try {
      let calendarId;
      
      if (Platform.OS === 'ios') {
        const defaultCalendar = await Calendar.getDefaultCalendarAsync();
        calendarId = defaultCalendar.id;
      } else {
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        const calendar = calendars.find(c => c.accessLevel === Calendar.CalendarAccessLevel.OWNER) || calendars[0];
        calendarId = calendar?.id;
      }

      if (calendarId) {
        const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 默认1小时
        await Calendar.createEventAsync(calendarId, {
          title: `[SimpleDo] ${title}`,
          startDate,
          endDate,
          timeZone: 'Asia/Shanghai',
        });
      }
    } catch (e) {
      console.log('日历同步失败:', e);
    }
  }

  // --- 添加任务逻辑 ---
  const addTask = async () => {
    if (task.trim().length === 0) return;
    
    const newTaskPayload = { 
      title: task, 
      priority: currentPriority, 
      is_completed: false,
      due_date: dueDate ? dueDate.toISOString() : null
    };
    
    // 乐观更新：先在界面显示
    const tempId = Date.now().toString();
    setTaskList(prev => [{ ...newTaskPayload, id: tempId, created_at: new Date().toISOString() }, ...prev]);

    // 1. 尝试写入手机日历 (失败不阻塞流程)
    if (dueDate) {
      await createCalendarEvent(task, dueDate);
    }

    // 2. 写入 Supabase
    const { data } = await supabase.from('tasks').insert([newTaskPayload]).select().single();
    if (data) {
      // 替换临时 ID
      setTaskList(prev => prev.map(t => t.id === tempId ? data : t));
    }

    // 重置状态
    setTask('');
    setCurrentPriority('low');
    setDueDate(null);
  };

  // --- 时间选择器处理 ---
  const onDateChange = (event, selectedDate) => {
    // 用户取消选择
    if (event.type === 'dismissed') {
        setShowDatePicker(false);
        return;
    }

    const currentDate = selectedDate || dueDate;
    
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (datePickerMode === 'date' && selectedDate) {
        setDueDate(currentDate);
        setDatePickerMode('time'); // 选完日期选时间
        setTimeout(() => setShowDatePicker(true), 100);
      } else {
        setDueDate(currentDate); // 选完时间
        setDatePickerMode('date'); 
      }
    } else {
      setDueDate(currentDate);
    }
  };

  const showDatepickerTrigger = () => {
    setDatePickerMode('date');
    setShowDatePicker(true);
  };

  // --- 辅助函数 ---
  const formatDueDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours().toString().padStart(2, '0');
    const minute = date.getMinutes().toString().padStart(2, '0');
    return `${month}月${day}日 ${hour}:${minute}`;
  };

  const getTodayDate = () => {
    const date = new Date();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const weekday = weekdays[date.getDay()];
    return `${month}月${day}日 · ${weekday}`;
  };

  // --- 任务操作 ---
  const toggleTask = async (item) => {
    const newStatus = !item.is_completed;
    setTaskList(taskList.map(t => t.id === item.id ? { ...t, is_completed: newStatus } : t));
    await supabase.from('tasks').update({ is_completed: newStatus }).eq('id', item.id);
  };

  const deleteTask = async (id) => {
    setTaskList(taskList.filter(t => t.id !== id));
    await supabase.from('tasks').delete().eq('id', id);
  };

  // --- 列表排序 ---
  const pendingTasks = taskList.filter(t => !t.is_completed);
  const completedTasks = taskList.filter(t => t.is_completed);
  const sortedPendingTasks = [...pendingTasks].sort((a, b) => {
    const weightA = priorityWeight[a.priority] || 1;
    const weightB = priorityWeight[b.priority] || 1;
    if (weightA === weightB) return new Date(b.created_at) - new Date(a.created_at);
    return weightB - weightA; 
  });

  // --- 组件渲染 ---
  const TaskCard = ({ item }) => (
    <View style={[styles.card, item.is_completed && styles.cardCompleted]}>
      <TouchableOpacity onPress={() => toggleTask(item)} style={styles.checkArea}>
        {item.is_completed ? <CheckCircle2 color="#10b981" size={24} /> : <Circle color={item.priority === 'high' ? '#ef4444' : "#cbd5e1"} size={24} />}
      </TouchableOpacity>
      
      <View style={styles.cardContent}>
        <Text style={[styles.cardTitle, item.is_completed && styles.textCompleted]} numberOfLines={2}>
          {item.title}
        </Text>
        
        {!item.is_completed && (
          <View style={styles.metaRow}>
            {item.priority !== 'low' && (
              <View style={[styles.badge, item.priority === 'high' ? styles.bgRed : styles.bgYellow]}>
                {item.priority === 'high' ? <Flame size={10} color="#ef4444" /> : <Star size={10} color="#f59e0b" />}
                <Text style={[styles.badgeText, item.priority === 'high' ? {color:'#ef4444'} : {color:'#f59e0b'}]}>
                  {item.priority === 'high' ? '紧急' : '重要'}
                </Text>
              </View>
            )}
            
            {item.due_date && (
               <View style={styles.dateBadge}>
                 <Clock size={10} color="#64748b" />
                 <Text style={styles.dateBadgeText}>{formatDueDate(item.due_date)}</Text>
               </View>
            )}
          </View>
        )}
      </View>
      
      <TouchableOpacity onPress={() => deleteTask(item.id)} style={styles.deleteButton}>
         <Trash2 color="#e2e8f0" size={18} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
            <Text style={styles.dateText}>{getTodayDate()}</Text>
            <Text style={styles.greetingText}>我的待办清单</Text>
        </View>
        <View style={styles.headerIcon}>
            <CalendarIcon color="#3b82f6" size={24} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          {sortedPendingTasks.map(item => <TaskCard key={item.id} item={item} />)}
          {sortedPendingTasks.length === 0 && (
            <View style={styles.emptyState}>
                <Coffee size={48} color="#cbd5e1" />
                <Text style={styles.emptyText}>任务清空，享受当下</Text>
            </View>
          )}
        </View>
        
        {completedTasks.length > 0 && (
          <View style={styles.section}>
            <TouchableOpacity style={styles.collapseHeader} onPress={() => setShowCompleted(!showCompleted)}>
              <Text style={styles.collapseTitle}>已完成 ({completedTasks.length})</Text>
              {showCompleted ? <ChevronDown size={18} color="#94a3b8"/> : <ChevronRight size={18} color="#94a3b8"/>}
            </TouchableOpacity>
            {showCompleted && completedTasks.map(item => <TaskCard key={item.id} item={item} />)}
          </View>
        )}
      </ScrollView>

      {/* --- 底部输入区域 (重点修复了 KeyboardAvoidingView) --- */}
      <KeyboardAvoidingView 
        // 关键修复 1: Android 也使用 'padding' 模式，对于 absolute 定位效果更好
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        // 关键修复 2: 增加偏移量，防止输入框紧贴键盘
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        style={styles.inputWrapper}
      >
        
        {/* 选中的时间展示条 */}
        {dueDate && (
          <View style={styles.selectedDateBar}>
            <View style={{flexDirection:'row', alignItems:'center'}}>
              <Clock size={14} color="#fff" />
              <Text style={{color:'#fff', marginLeft:6, fontWeight:'600'}}>
                提醒时间：{formatDueDate(dueDate.toISOString())}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setDueDate(null)}>
              <X size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputSurface}>
            {/* 工具栏：优先级(带文字) + 日历 */}
            <View style={styles.toolRow}>
                <View style={{flexDirection:'row', gap: 8}}>
                  {[
                    { key: 'high', label: '紧急', color: '#ef4444' },
                    { key: 'medium', label: '重要', color: '#f59e0b' },
                    { key: 'low', label: '普通', color: '#3b82f6' }
                  ].map((opt) => (
                    <TouchableOpacity 
                      key={opt.key} 
                      onPress={() => setCurrentPriority(opt.key)} 
                      style={[
                        styles.chip, 
                        currentPriority === opt.key ? { backgroundColor: opt.color, borderColor: opt.color } : styles.chipInactive
                      ]}
                    >
                      <View style={[styles.dot, { backgroundColor: currentPriority === opt.key ? '#fff' : opt.color }]} />
                      <Text style={[
                        styles.chipText, 
                        currentPriority === opt.key ? { color: '#fff' } : { color: '#64748b' }
                      ]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity onPress={showDatepickerTrigger} style={[styles.iconBtn, dueDate && styles.iconBtnActive]}>
                   <CalendarIcon size={20} color={dueDate ? "#2563eb" : "#64748b"} />
                </TouchableOpacity>
            </View>

            <View style={styles.inputRow}>
                <TextInput 
                    style={styles.textInput} 
                    placeholder="添加任务..." 
                    placeholderTextColor="#94a3b8"
                    value={task}
                    onChangeText={setTask}
                />
                <TouchableOpacity style={[styles.sendButton, { opacity: task ? 1 : 0.5 }]} onPress={addTask} disabled={!task}>
                    <Plus color="#fff" size={24} />
                </TouchableOpacity>
            </View>
        </View>
      </KeyboardAvoidingView>
      
      {/* Android/iOS 通用日期选择器 */}
      {showDatePicker && (
        <DateTimePicker
          testID="dateTimePicker"
          value={dueDate || new Date()}
          mode={datePickerMode}
          is24Hour={true}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onDateChange}
          minimumDate={new Date()}
        />
      )}
      
      {/* iOS 专用遮罩 (因为 iOS DatePicker 是嵌入式的) */}
      {Platform.OS === 'ios' && showDatePicker && (
        <View style={styles.iosDatePickerOverlay}>
           <View style={styles.iosDatePickerContainer}>
             <View style={{flexDirection:'row', justifyContent:'space-between', marginBottom:10}}>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}><Text style={{color:'#64748b', fontSize:16}}>取消</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}><Text style={{color:'#2563eb', fontSize:16, fontWeight:'bold'}}>确认</Text></TouchableOpacity>
             </View>
             <DateTimePicker
                value={dueDate || new Date()}
                mode="datetime"
                display="spinner"
                onChange={(e, d) => setDueDate(d || dueDate)}
                minimumDate={new Date()}
                style={{height: 150}}
             />
           </View>
        </View>
      )}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { padding: 24, paddingTop: 40, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greetingText: { fontSize: 28, fontWeight: '800', color: '#0f172a' },
  dateText: { fontSize: 12, fontWeight: '700', color: '#cbd5e1', letterSpacing: 2 },
  headerIcon: { width: 44, height: 44, backgroundColor: '#eff6ff', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },

  scrollContent: { paddingBottom: 180 }, // 底部留白，防止内容被输入框遮挡
  section: { paddingHorizontal: 20, marginBottom: 20 },
  emptyState: { alignItems: 'center', marginTop: 40, opacity: 0.8 },
  emptyText: { marginTop: 16, color: '#94a3b8' },

  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, marginBottom: 12, borderRadius: 16, shadowColor: '#64748b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  cardCompleted: { backgroundColor: '#f1f5f9', shadowOpacity: 0 },
  cardContent: { flex: 1, marginHorizontal: 12 },
  cardTitle: { fontSize: 16, fontWeight: '500', color: '#1e293b' },
  textCompleted: { color: '#94a3b8', textDecorationLine: 'line-through' },
  
  metaRow: { flexDirection: 'row', marginTop: 6, gap: 8 },
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  bgRed: { backgroundColor: '#fee2e2' },
  bgYellow: { backgroundColor: '#fef3c7' },
  badgeText: { fontSize: 10, fontWeight: '700', marginLeft: 4 },
  
  dateBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  dateBadgeText: { fontSize: 10, color: '#64748b', marginLeft: 4, fontWeight: '500' },

  collapseHeader: { flexDirection: 'row', paddingVertical: 12 },
  collapseTitle: { marginLeft: 6, color: '#94a3b8', fontWeight: '600' },

  inputWrapper: { position: 'absolute', bottom: 0, width: '100%' },
  selectedDateBar: { backgroundColor: '#2563eb', padding: 10, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  
  inputSurface: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 30, shadowColor: '#000', shadowOffset: {width:0, height:-5}, shadowOpacity: 0.05, shadowRadius: 20, elevation: 20 },
  
  toolRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#fff' },
  chipInactive: { borderColor: '#e2e8f0' },
  chipText: { fontSize: 12, fontWeight: '600', marginLeft: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  
  iconBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 10 },
  iconBtnActive: { backgroundColor: '#dbeafe' },

  inputRow: { flexDirection: 'row', alignItems: 'center' },
  textInput: { flex: 1, height: 50, backgroundColor: '#f1f5f9', borderRadius: 14, paddingHorizontal: 16, fontSize: 16 },
  sendButton: { width: 50, height: 50, backgroundColor: '#2563eb', borderRadius: 14, marginLeft: 12, justifyContent: 'center', alignItems: 'center' },

  iosDatePickerOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end' },
  iosDatePickerContainer: { backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  
  deleteButton: { padding: 8 }
});