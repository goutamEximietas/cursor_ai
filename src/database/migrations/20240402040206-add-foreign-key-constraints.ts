'use strict';
module.exports = {
  up: async (queryInterface:any, Sequelize:any) => {
    await queryInterface.addConstraint('Candidates', {
      fields: ['createdBy'],
      type: 'foreign key',
      name: 'fk_candidates_createdBy',
      references: {
        table: 'Users',
        field: 'email'
      },
      onDelete: 'CASCADE'
    });

      await queryInterface.addConstraint('Candidates', {
        fields: ['updatedBy'],
        type: 'foreign key',
        name: 'fk_candidates_updatedBy',
        references: {
          table: 'Users',
          field: 'email'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Applications', {
        fields: ['createdBy'],
        type: 'foreign key',
        name: 'fk_applicationModels_createdBy',
        references: {
          table: 'Users',
          field: 'email'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Feedbacks', {
        fields: ['applicationID'],
        type: 'foreign key',
        name: 'fk_feedback_applicationID',
        references: {
          table: 'Applications',
          field: 'applicationID'
        },
        onDelete: 'CASCADE'
      });
      await queryInterface.addConstraint('Applications', {
        fields: ['updatedBy'],
        type: 'foreign key',
        name: 'fk_applicationModels_updatedBy',
        references: {
          table: 'Users',
          field: 'email'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Applications', {
        fields: ['requisitionID'],
        type: 'foreign key',
        name: 'fk_applicationModels_requisitionID',
        references: {
          table: 'Requisitions',
          field: 'requisitionID'
        },
        onDelete: 'CASCADE'
      });


      await queryInterface.addConstraint('Applications', {
        fields: ['candidateID'],
        type: 'foreign key',
        name: 'fk_applicationModels_candidateID',
        references: {
          table: 'Candidates',
          field: 'candidateID'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Feedbacks', {
        fields: ['createdBy'],
        type: 'foreign key',
        name: 'fk_feedback_createdBy',
        references: {
          table: 'Users',
          field: 'email'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Feedbacks', {
        fields: ['interviewID'],
        type: 'foreign key',
        name: 'fk_feedback_interviewID',
        references: {
          table: 'Interviews',
          field: 'interviewID'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Interviews', {
        fields: ['createdBy'],
        type: 'foreign key',
        name: 'fk_interviews_createdBy',
        references: {
          table: 'Users',
          field: 'email'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Interviews', {
        fields: ['updatedBy'],
        type: 'foreign key',
        name: 'fk_interviews_updatedBy',
        references: {
          table: 'Users',
          field: 'email'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Interviews', {
        fields: ['requisitionID'],
        type: 'foreign key',
        name: 'fk_interviews_requisitionID',
        references: {
          table: 'Requisitions',
          field: 'requisitionID'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Interviews', {
        fields: ['applicationID'],
        type: 'foreign key',
        name: 'fk_interviews_applicationID',
        references: {
          table: 'Applications',
          field: 'applicationID'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Requisitions', {
        fields: ['createdBy'],
        type: 'foreign key',
        name: 'fk_requisitions_createdBy',
        references: {
          table: 'Users',
          field: 'email'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Requisitions', {
        fields: ['updatedBy'],
        type: 'foreign key',
        name: 'fk_requisitions_updatedBy',
        references: {
          table: 'Users',
          field: 'email'
        },
        onDelete: 'CASCADE'
      });

      await queryInterface.addConstraint('Requisitions', {
        fields: ['businessUnit'],
        type: 'foreign key',
        name: 'fk_requisitions_businessUnit',
        references: {
          table: 'BusinessUnits',
          field: 'businessUnit'
        },
        onDelete: 'CASCADE'
      });
    },

    down: async (queryInterface:any, Sequelize:any) => {
      // Define the logic for reverting the migration (removing constraints) in the down method
      await queryInterface.removeConstraint('Candidates', 'fk_candidates_createdBy');
      await queryInterface.removeConstraint('Candidates', 'fk_candidates_updatedBy');
      await queryInterface.removeConstraint('Applications', 'fk_applicationModels_createdBy');
      await queryInterface.removeConstraint('Applications', 'fk_applicationModels_updatedBy');
      await queryInterface.removeConstraint('Applications', 'fk_applicationModels_requisitionID');
      await queryInterface.removeConstraint('Applications', 'fk_applicationModels_candidateID');
      await queryInterface.removeConstraint('Feedbacks', 'fk_feedback_createdBy');
      await queryInterface.removeConstraint('Feedbacks', 'fk_feedback_interviewID');
      await queryInterface.removeConstraint('Feedbacks', 'fk_feedback_applicationID');
      await queryInterface.removeConstraint('Interviews', 'fk_interviews_createdBy');
      await queryInterface.removeConstraint('Interviews', 'fk_interviews_updatedBy');
      await queryInterface.removeConstraint('Interviews', 'fk_interviews_requisitionID');
      await queryInterface.removeConstraint('Interviews', 'fk_interviews_applicationID');
      await queryInterface.removeConstraint('Requisitions', 'fk_requisitions_createdBy');
      await queryInterface.removeConstraint('Requisitions', 'fk_requisitions_updatedBy');
      await queryInterface.removeConstraint('Requisitions', 'fk_requisitions_businessUnit');
    }
  };
